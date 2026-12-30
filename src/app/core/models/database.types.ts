import { Language } from '../i18n/translations';

export interface Profile {
  user_id: string;
  display_name: string | null;
  full_name: string | null;
  username: string | null;
  avatar_url: string | null;
  bio: string | null;
  country: string | null;
  timezone: string | null;
  social_links: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface ProfileUpdate {
  display_name?: string | null;
  full_name?: string | null;
  timezone?: string | null;
}

export interface UserPreferences {
  user_id: string;
  language: Language;
  pomodoro_min: number;
  short_break_min: number;
  long_break_min: number;
  cycles_before_long_break: number;
  sound_enabled: boolean;
  notifications_enabled: boolean;
  auto_start_break: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserPreferencesUpdate {
  language?: Language;
  pomodoro_min?: number;
  short_break_min?: number;
  long_break_min?: number;
  cycles_before_long_break?: number;
  sound_enabled?: boolean;
  notifications_enabled?: boolean;
  auto_start_break?: boolean;
}
