import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { logDevError } from '../errors/log-dev-error';
import { I18nService } from '../i18n/i18n.service';
import { SupabaseService } from '../supabase/supabase.service';
import { UserDataService } from '../user/user-data.service';
import { DailySummary, FocusSession, SessionStatus, SessionType } from '../models/database.types';

export interface DailyBarStat {
  dateKey: string;
  label: string;
  focusedMinutes: number;
  isToday: boolean;
}

export interface WeeklySummary {
  focusedMinutes: number;
  completedSessions: number;
  fiveMinCompleted: number;
  fiveMinContinued: number;
  fiveMinContinuationRate: number | null;
  dailyBars: DailyBarStat[];
}

export interface CreateSessionInput {
  task_id?: string | null;
  session_type: SessionType;
  target_duration_sec: number;
  actual_duration_sec: number;
  paused_duration_sec?: number;
  status: SessionStatus;
  continued_after?: boolean | null;
  started_at: string;
  ended_at: string;
}

export interface SessionSaveResult {
  data: FocusSession | null;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class SessionsService {
  private readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  private readonly userData = inject(UserDataService);
  private readonly i18n = inject(I18nService);

  readonly recentSessions = signal<FocusSession[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly activeTimezone = computed(
    () =>
      this.userData.profile()?.timezone ||
      this.userData.detectBrowserTimezone() ||
      'UTC',
  );

  readonly todaySessions = computed(() => {
    const tz = this.activeTimezone();
    const todayKey = this.dateKeyInTimezone(new Date(), tz);
    return this.recentSessions().filter(
      (s) => this.dateKeyInTimezone(new Date(s.started_at), tz) === todayKey,
    );
  });

  readonly dailySummary = computed<DailySummary>(() => {
    const items = this.todaySessions();
    const focusedSeconds = items.reduce((sum, s) => sum + (s.actual_duration_sec || 0), 0);
    const pomodorosCompleted = items.filter(
      (s) => s.session_type === 'pomodoro' && s.status === 'completed',
    ).length;
    const fiveMinStarted = items.filter((s) => s.session_type === 'five_min_rule').length;

    return {
      focusedMinutes: Math.round(focusedSeconds / 60),
      pomodorosCompleted,
      fiveMinStarted,
    };
  });

  readonly focusedSecondsByTask = computed<Record<string, number>>(() => {
    const totals: Record<string, number> = {};
    for (const s of this.recentSessions()) {
      if (!s.task_id) continue;
      totals[s.task_id] = (totals[s.task_id] ?? 0) + (s.actual_duration_sec || 0);
    }
    return totals;
  });

  readonly weeklySummary = computed<WeeklySummary>(() => {
    const tz = this.activeTimezone();
    const sessions = this.recentSessions();

    const dayBuckets = new Map<string, number>();
    const days: { dateKey: string; date: Date; isToday: boolean }[] = [];
    const now = new Date();

    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now.getTime() - offset * 86_400_000);
      const key = this.dateKeyInTimezone(d, tz);
      if (!dayBuckets.has(key)) {
        dayBuckets.set(key, 0);
        days.push({ dateKey: key, date: d, isToday: offset === 0 });
      }
    }

    let focusedSeconds = 0;
    let completedSessions = 0;
    let fiveMinCompleted = 0;
    let fiveMinContinued = 0;

    for (const s of sessions) {
      const key = this.dateKeyInTimezone(new Date(s.started_at), tz);
      if (!dayBuckets.has(key)) continue;

      const sec = s.actual_duration_sec || 0;
      focusedSeconds += sec;
      dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + sec);

      if (s.status === 'completed') {
        completedSessions++;
        if (s.session_type === 'five_min_rule') {
          fiveMinCompleted++;
          if (s.continued_after) {
            fiveMinContinued++;
          }
        }
      }
    }

    const dailyBars: DailyBarStat[] = days.map(({ dateKey, date, isToday }) => ({
      dateKey,
      label: this.shortDayLabel(date, tz),
      focusedMinutes: Math.round((dayBuckets.get(dateKey) ?? 0) / 60),
      isToday,
    }));

    return {
      focusedMinutes: Math.round(focusedSeconds / 60),
      completedSessions,
      fiveMinCompleted,
      fiveMinContinued,
      fiveMinContinuationRate:
        fiveMinCompleted > 0 ? Math.round((fiveMinContinued / fiveMinCompleted) * 100) : null,
      dailyBars,
    };
  });

  private loadedUserId: string | null = null;

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user) {
        this.recentSessions.set([]);
        this.loadedUserId = null;
        return;
      }

      if (this.loadedUserId !== user.id) {
        void this.load(user.id);
      }
    });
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
      const { data, error } = await client
        .from('focus_sessions')
        .select('*')
        .eq('user_id', id)
        .order('started_at', { ascending: false })
        .limit(200);

      if (error) {
        logDevError('sessions:load', error.message);
        this.error.set(this.i18n.t().auth.genericError);
        return;
      }

      this.recentSessions.set((data ?? []) as FocusSession[]);
      this.loadedUserId = id;
    } finally {
      this.loading.set(false);
    }
  }

  async recordSession(input: CreateSessionInput): Promise<SessionSaveResult> {
    const client = this.supabase.client;
    const userId = this.auth.user()?.id;
    if (!client || !userId) {
      return { data: null, error: 'Not authenticated' };
    }

    const timezone = this.activeTimezone();

    const { data, error } = await client
      .from('focus_sessions')
      .insert({
        user_id: userId,
        task_id: input.task_id ?? null,
        session_type: input.session_type,
        target_duration_sec: Math.max(0, Math.round(input.target_duration_sec)),
        actual_duration_sec: Math.max(0, Math.round(input.actual_duration_sec)),
        paused_duration_sec: Math.max(0, Math.round(input.paused_duration_sec ?? 0)),
        status: input.status,
        continued_after: input.continued_after ?? null,
        timezone,
        started_at: input.started_at,
        ended_at: input.ended_at,
      })
      .select('*')
      .single();

    if (error) {
      logDevError('sessions:record', error.message);
      return { data: null, error: this.i18n.t().auth.genericError };
    }

    const created = data as FocusSession;
    this.recentSessions.update((list) => [created, ...list]);
    return { data: created, error: null };
  }

  private shortDayLabel(date: Date, timeZone: string): string {
    try {
      return new Intl.DateTimeFormat(undefined, {
        timeZone,
        weekday: 'short',
      }).format(date);
    } catch {
      return date.toISOString().slice(5, 10);
    }
  }

  private dateKeyInTimezone(date: Date, timeZone: string): string {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(date);
    } catch {
      return date.toISOString().slice(0, 10);
    }
  }
}
