import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { Language } from '../../core/i18n/translations';
import { UserDataService } from '../../core/user/user-data.service';
import { WorkspaceHeaderComponent } from '../workspace/workspace-header.component';

@Component({
  selector: 'app-settings',
  imports: [FormsModule, WorkspaceHeaderComponent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  readonly userData = inject(UserDataService);

  // Profile fields
  readonly displayName = signal('');
  readonly fullName = signal('');
  readonly timezone = signal('');

  // Preferences fields
  readonly language = signal<Language>('en');
  readonly pomodoroMin = signal(25);
  readonly shortBreakMin = signal(5);
  readonly longBreakMin = signal(15);
  readonly cyclesBeforeLongBreak = signal(4);
  readonly soundEnabled = signal(true);
  readonly notificationsEnabled = signal(false);
  readonly autoStartBreak = signal(false);

  // UI state
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly notificationPermission = signal<NotificationPermission | 'unsupported'>(
    this.readNotificationPermission(),
  );

  readonly avatarUrl = computed(() => this.userData.profile()?.avatar_url ?? null);
  readonly initials = computed(() => {
    const base =
      this.displayName().trim() ||
      this.userData.profile()?.display_name ||
      this.auth.user()?.email ||
      'U';
    return base.slice(0, 1).toUpperCase();
  });

  private formHydrated = false;

  constructor() {
    effect(() => {
      const profile = this.userData.profile();
      const prefs = this.userData.preferences();

      if (!this.formHydrated && (profile || prefs)) {
        if (profile) {
          this.displayName.set(profile.display_name ?? '');
          this.fullName.set(profile.full_name ?? '');
          this.timezone.set(profile.timezone ?? this.userData.detectBrowserTimezone() ?? '');
        }
        if (prefs) {
          this.language.set(prefs.language);
          this.pomodoroMin.set(prefs.pomodoro_min);
          this.shortBreakMin.set(prefs.short_break_min);
          this.longBreakMin.set(prefs.long_break_min);
          this.cyclesBeforeLongBreak.set(prefs.cycles_before_long_break);
          this.soundEnabled.set(prefs.sound_enabled);
          this.notificationsEnabled.set(prefs.notifications_enabled);
          this.autoStartBreak.set(prefs.auto_start_break);
        }
        if (profile && prefs) {
          this.formHydrated = true;
        }
      }
    });
  }

  async onToggleNotifications(checked: boolean): Promise<void> {
    if (!checked) {
      this.notificationsEnabled.set(false);
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      this.notificationPermission.set('unsupported');
      this.notificationsEnabled.set(false);
      return;
    }

    let permission = Notification.permission;
    if (permission === 'default') {
      permission = await Notification.requestPermission();
    }
    this.notificationPermission.set(permission);
    this.notificationsEnabled.set(permission === 'granted');
  }

  async onSave(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const pomodoro = Number(this.pomodoroMin());
    const shortBreak = Number(this.shortBreakMin());
    const longBreak = Number(this.longBreakMin());
    const cycles = Number(this.cyclesBeforeLongBreak());

    if (
      !this.inRange(pomodoro, 1, 120) ||
      !this.inRange(shortBreak, 1, 60) ||
      !this.inRange(longBreak, 1, 90) ||
      !this.inRange(cycles, 1, 12)
    ) {
      this.errorMessage.set(this.i18n.t().settings.validationError);
      return;
    }

    this.saving.set(true);
    try {
      const [profileRes, prefsRes] = await Promise.all([
        this.userData.updateProfile({
          display_name: this.displayName(),
          full_name: this.fullName(),
          timezone: this.timezone(),
        }),
        this.userData.updatePreferences({
          language: this.language(),
          pomodoro_min: Math.round(pomodoro),
          short_break_min: Math.round(shortBreak),
          long_break_min: Math.round(longBreak),
          cycles_before_long_break: Math.round(cycles),
          sound_enabled: this.soundEnabled(),
          notifications_enabled: this.notificationsEnabled(),
          auto_start_break: this.autoStartBreak(),
        }),
      ]);

      const err = profileRes.error || prefsRes.error;
      if (err) {
        this.errorMessage.set(err || this.i18n.t().settings.saveError);
        return;
      }

      this.successMessage.set(this.i18n.t().settings.savedSuccess);
    } finally {
      this.saving.set(false);
    }
  }

  private inRange(value: number, min: number, max: number): boolean {
    return Number.isFinite(value) && value >= min && value <= max;
  }

  private readNotificationPermission(): NotificationPermission | 'unsupported' {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  }
}
