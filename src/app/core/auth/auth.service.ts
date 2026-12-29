import { Injectable, computed, inject, signal } from '@angular/core';
import { Session, User } from '@supabase/supabase-js';
import { SupabaseService } from '../supabase/supabase.service';

export interface AuthResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SupabaseService);

  readonly session = signal<Session | null>(null);
  readonly user = computed<User | null>(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => Boolean(this.user()));
  readonly isConfigured = this.supabase.isConfigured;

  private readonly readyPromise: Promise<void>;

  constructor() {
    this.readyPromise = this.initSession();
  }

  waitUntilReady(): Promise<void> {
    return this.readyPromise;
  }

  private async initSession(): Promise<void> {
    const client = this.supabase.client;
    if (!client) {
      return;
    }

    const { data } = await client.auth.getSession();
    this.session.set(data.session ?? null);

    client.auth.onAuthStateChange((_event, nextSession) => {
      this.session.set(nextSession);
    });
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    const client = this.supabase.client;
    if (!client) {
      return { error: 'SUPABASE_NOT_CONFIGURED' };
    }

    const { error } = await client.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  }

  async signUpWithEmail(email: string, password: string, name?: string): Promise<AuthResult> {
    const client = this.supabase.client;
    if (!client) {
      return { error: 'SUPABASE_NOT_CONFIGURED' };
    }

    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: name?.trim() ? { data: { full_name: name.trim() } } : undefined,
    });

    if (error) {
      return { error: error.message };
    }

    return {
      error: null,
      needsEmailConfirmation: !data.session,
    };
  }

  async signInWithGoogle(): Promise<AuthResult> {
    const client = this.supabase.client;
    if (!client) {
      return { error: 'SUPABASE_NOT_CONFIGURED' };
    }

    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/app` : undefined;

    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });

    return { error: error?.message ?? null };
  }

  async signOut(): Promise<void> {
    const client = this.supabase.client;
    if (!client) {
      return;
    }
    await client.auth.signOut();
    this.session.set(null);
  }
}
