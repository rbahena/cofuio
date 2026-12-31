import { Injectable, effect, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { logDevError } from '../errors/log-dev-error';
import { I18nService } from '../i18n/i18n.service';
import { SupabaseService } from '../supabase/supabase.service';
import {
  Profile,
  ProfileUpdate,
  UserPreferences,
  UserPreferencesUpdate,
} from '../models/database.types';

export interface SaveResult {
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class UserDataService {
  private readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  readonly profile = signal<Profile | null>(null);
  readonly preferences = signal<UserPreferences | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private loadedUserId: string | null = null;

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user) {
        this.profile.set(null);
        this.preferences.set(null);
        this.loadedUserId = null;
        return;
      }

      if (this.loadedUserId !== user.id) {
        void this.load(user.id);
      }
    });
  }

  detectBrowserTimezone(): string | null {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    } catch {
      return null;
    }
  }

  async load(userId?: string): Promise<void> {
    const client = this.supabase.client;
    const id = userId ?? this.auth.user()?.id;
    if (!client || !id) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      const [profileRes, prefsRes] = await Promise.all([
        client.from('profiles').select('*').eq('user_id', id).maybeSingle(),
        client.from('user_preferences').select('*').eq('user_id', id).maybeSingle(),
      ]);

      if (profileRes.error) {
        logDevError('user-data:load-profile', profileRes.error.message);
        this.error.set(this.i18n.t().settings.saveError);
        return;
      }
      if (prefsRes.error) {
        logDevError('user-data:load-preferences', prefsRes.error.message);
        this.error.set(this.i18n.t().settings.saveError);
        return;
      }

      let profileData = profileRes.data as Profile | null;
      const prefsData = prefsRes.data as UserPreferences | null;

      // Auto-fill timezone on first visit so future analytics match local time.
      const detectedTz = this.detectBrowserTimezone();
      if (profileData && !profileData.timezone && detectedTz) {
        const { data: updatedProfile } = await client
          .from('profiles')
          .update({ timezone: detectedTz })
          .eq('user_id', id)
          .select('*')
          .single();

        if (updatedProfile) {
          profileData = updatedProfile as Profile;
        }
      }

      this.profile.set(profileData);
      this.preferences.set(prefsData);
      this.loadedUserId = id;

      if (prefsData?.language === 'en' || prefsData?.language === 'es') {
        this.i18n.setLanguage(prefsData.language);
      }
    } finally {
      this.loading.set(false);
    }
  }

  async updateProfile(patch: ProfileUpdate): Promise<SaveResult> {
    const client = this.supabase.client;
    const id = this.auth.user()?.id;
    if (!client || !id) {
      return { error: 'Not authenticated' };
    }

    const { data, error } = await client
      .from('profiles')
      .update({
        display_name: patch.display_name?.trim() || null,
        full_name: patch.full_name?.trim() || null,
        timezone: patch.timezone?.trim() || null,
      })
      .eq('user_id', id)
      .select('*')
      .single();

    if (error) {
      logDevError('user-data:update', error.message);
      return { error: this.i18n.t().settings.saveError };
    }

    this.profile.set(data as Profile);
    return { error: null };
  }

  async updatePreferences(patch: UserPreferencesUpdate): Promise<SaveResult> {
    const client = this.supabase.client;
    const id = this.auth.user()?.id;
    if (!client || !id) {
      return { error: 'Not authenticated' };
    }

    const { data, error } = await client
      .from('user_preferences')
      .update(patch)
      .eq('user_id', id)
      .select('*')
      .single();

    if (error) {
      logDevError('user-data:update', error.message);
      return { error: this.i18n.t().settings.saveError };
    }

    const updated = data as UserPreferences;
    this.preferences.set(updated);
    if (updated.language === 'en' || updated.language === 'es') {
      this.i18n.setLanguage(updated.language);
    }
    return { error: null };
  }
}
