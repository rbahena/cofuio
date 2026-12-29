import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly isConfigured: boolean;
  private readonly clientInstance: SupabaseClient | null;

  constructor() {
    this.isConfigured = Boolean(
      environment.supabaseUrl?.trim() && environment.supabaseAnonKey?.trim(),
    );

    this.clientInstance = this.isConfigured
      ? createClient(environment.supabaseUrl, environment.supabaseAnonKey)
      : null;
  }

  get client(): SupabaseClient | null {
    return this.clientInstance;
  }
}
