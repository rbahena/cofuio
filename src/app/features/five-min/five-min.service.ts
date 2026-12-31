import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { AlertsService } from '../../core/focus/alerts.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { SessionsService } from '../../core/sessions/sessions.service';
import { UserDataService } from '../../core/user/user-data.service';
import { PomodoroService } from '../pomodoro/pomodoro.service';

export type FiveMinStage =
  | 'setup'
  | 'running'
  | 'paused'
  | 'decision'
  | 'free_running'
  | 'free_paused';

interface PersistedFiveMinState {
  stage: FiveMinStage;
  taskId: string | null;
  taskTitle: string | null;
  // Five-minute countdown timestamps
  countdownStartMs: number | null;
  countdownEndMs: number | null;
  remainingSec: number;
  pausedAtMs: number | null;
  pausedAccumulatedSec: number;
  // Free continuation timestamps
  freeStartMs: number | null;
  freeActiveStartedAtMs: number | null;
  freeElapsedSec: number;
  freePausedAtMs: number | null;
  freePausedAccumulatedSec: number;
}

const STORAGE_KEY = 'cofuio_five_min_state';
const FIVE_MIN_SEC = 5 * 60;
const MIN_CANCEL_LOG_SEC = 15;

@Injectable({ providedIn: 'root' })
export class FiveMinService {
  private readonly auth = inject(AuthService);
  private readonly userData = inject(UserDataService);
  private readonly sessions = inject(SessionsService);
  private readonly alerts = inject(AlertsService);
  private readonly i18n = inject(I18nService);
  private readonly pomodoro = inject(PomodoroService);

  readonly targetSec = FIVE_MIN_SEC;

  readonly stage = signal<FiveMinStage>('setup');
  readonly taskId = signal<string | null>(null);
  readonly taskTitle = signal<string | null>(null);
  readonly remainingSec = signal(FIVE_MIN_SEC);
  readonly freeElapsedSec = signal(0);
  readonly saving = signal(false);
  readonly statusMessage = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);

  readonly progress = computed(() => {
    const s = this.stage();
    if (s === 'free_running' || s === 'free_paused') {
      return 1;
    }
    if (s === 'decision') {
      return 1;
    }
    const elapsed = Math.min(FIVE_MIN_SEC, Math.max(0, FIVE_MIN_SEC - this.remainingSec()));
    return elapsed / FIVE_MIN_SEC;
  });

  readonly formattedTime = computed(() => {
    const s = this.stage();
    if (s === 'free_running' || s === 'free_paused') {
      const total = Math.max(0, Math.floor(this.freeElapsedSec()));
      const hrs = Math.floor(total / 3600);
      const mins = Math.floor((total % 3600) / 60);
      const secs = total % 60;
      if (hrs > 0) {
        return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
      return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    const total = Math.max(0, Math.ceil(this.remainingSec()));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  });

  private countdownStartMs: number | null = null;
  private countdownEndMs: number | null = null;
  private pausedAtMs: number | null = null;
  private pausedAccumulatedSec = 0;

  private freeStartMs: number | null = null;
  private freeActiveStartedAtMs: number | null = null;
  private freePausedAtMs: number | null = null;
  private freePausedAccumulatedSec = 0;

  private tickHandle: number | null = null;

  constructor() {
    this.restoreFromStorage();

    // Update browser tab title while actively running.
    effect(() => {
      if (typeof document === 'undefined') return;
      const s = this.stage();
      if (s === 'running' || s === 'free_running') {
        document.title = `${this.formattedTime()} · cofuio`;
      } else if (this.pomodoro.status() !== 'running') {
        document.title = this.i18n.t().meta.title;
      }
    });

    // Clear active and persisted state on sign-out (wait for initial session check).
    effect(() => {
      if (this.auth.initialized() && !this.auth.user()) {
        this.resetInternal();
        this.statusMessage.set(null);
        this.saveError.set(null);
      }
    });
  }

  start(taskId: string | null, taskTitle: string | null): void {
    this.statusMessage.set(null);
    this.saveError.set(null);

    const now = Date.now();
    this.taskId.set(taskId || null);
    this.taskTitle.set(taskTitle?.trim() || null);
    this.countdownStartMs = now;
    this.countdownEndMs = now + FIVE_MIN_SEC * 1000;
    this.pausedAtMs = null;
    this.pausedAccumulatedSec = 0;
    this.remainingSec.set(FIVE_MIN_SEC);
    this.stage.set('running');
    this.startTicking();
    this.persist();
  }

  pause(): void {
    const now = Date.now();
    if (this.stage() === 'running') {
      this.syncCountdown(now);
      this.countdownEndMs = null;
      this.pausedAtMs = now;
      this.stage.set('paused');
      this.stopTicking();
      this.persist();
    } else if (this.stage() === 'free_running') {
      this.syncFree(now);
      this.freeActiveStartedAtMs = null;
      this.freePausedAtMs = now;
      this.stage.set('free_paused');
      this.stopTicking();
      this.persist();
    }
  }

  resume(): void {
    const now = Date.now();
    if (this.stage() === 'paused') {
      if (this.pausedAtMs !== null) {
        this.pausedAccumulatedSec += Math.max(0, Math.round((now - this.pausedAtMs) / 1000));
        this.pausedAtMs = null;
      }
      this.countdownEndMs = now + this.remainingSec() * 1000;
      this.stage.set('running');
      this.startTicking();
      this.persist();
    } else if (this.stage() === 'free_paused') {
      if (this.freePausedAtMs !== null) {
        this.freePausedAccumulatedSec += Math.max(
          0,
          Math.round((now - this.freePausedAtMs) / 1000),
        );
        this.freePausedAtMs = null;
      }
      this.freeActiveStartedAtMs = now - this.freeElapsedSec() * 1000;
      this.stage.set('free_running');
      this.startTicking();
      this.persist();
    }
  }

  async cancel(): Promise<void> {
    this.stopTicking();
    const s = this.stage();
    const now = Date.now();

    if (s === 'running' || s === 'paused') {
      if (s === 'running') this.syncCountdown(now);
      const elapsedSec = Math.max(0, Math.round(FIVE_MIN_SEC - this.remainingSec()));

      if (elapsedSec >= MIN_CANCEL_LOG_SEC) {
        const extraPause =
          this.pausedAtMs !== null ? Math.max(0, Math.round((now - this.pausedAtMs) / 1000)) : 0;

        this.saving.set(true);
        try {
          const res = await this.sessions.recordSession({
            task_id: this.taskId(),
            session_type: 'five_min_rule',
            target_duration_sec: FIVE_MIN_SEC,
            actual_duration_sec: elapsedSec,
            paused_duration_sec: this.pausedAccumulatedSec + extraPause,
            status: 'cancelled',
            continued_after: false,
            started_at: new Date(this.countdownStartMs ?? now - elapsedSec * 1000).toISOString(),
            ended_at: new Date(now).toISOString(),
          });
          if (res.error) {
            this.saveError.set(res.error);
          } else {
            this.statusMessage.set(this.i18n.t().fiveMin.cancelledSaved);
          }
        } finally {
          this.saving.set(false);
        }
      }
    }

    this.resetInternal();
  }

  async chooseContinuePomodoro(): Promise<boolean> {
    this.saving.set(true);
    this.saveError.set(null);

    try {
      const saved = await this.recordFiveMinCompleted(true);
      if (!saved) return false;

      const linkedTaskId = this.taskId();
      this.resetInternal();
      this.pomodoro.startFocusWithTask(linkedTaskId);
      return true;
    } finally {
      this.saving.set(false);
    }
  }

  async chooseContinueFree(): Promise<void> {
    this.saving.set(true);
    this.saveError.set(null);

    try {
      const saved = await this.recordFiveMinCompleted(true);
      if (!saved) return;

      const now = Date.now();
      this.freeStartMs = now;
      this.freeActiveStartedAtMs = now;
      this.freeElapsedSec.set(0);
      this.freePausedAtMs = null;
      this.freePausedAccumulatedSec = 0;
      this.stage.set('free_running');
      this.startTicking();
      this.persist();
    } finally {
      this.saving.set(false);
    }
  }

  async chooseStopAndLog(): Promise<void> {
    this.saving.set(true);
    this.saveError.set(null);

    try {
      const saved = await this.recordFiveMinCompleted(false);
      if (!saved) return;

      this.statusMessage.set(this.i18n.t().fiveMin.stoppedSaved);
      this.resetInternal();
    } finally {
      this.saving.set(false);
    }
  }

  async finishFreeSession(): Promise<void> {
    this.stopTicking();
    const now = Date.now();
    if (this.stage() === 'free_running') {
      this.syncFree(now);
    }

    const elapsedSec = Math.max(0, Math.round(this.freeElapsedSec()));
    const extraPause =
      this.freePausedAtMs !== null
        ? Math.max(0, Math.round((now - this.freePausedAtMs) / 1000))
        : 0;

    this.saving.set(true);
    this.saveError.set(null);

    try {
      if (elapsedSec >= 1) {
        const res = await this.sessions.recordSession({
          task_id: this.taskId(),
          session_type: 'free',
          target_duration_sec: 0,
          actual_duration_sec: elapsedSec,
          paused_duration_sec: this.freePausedAccumulatedSec + extraPause,
          status: 'completed',
          started_at: new Date(this.freeStartMs ?? now - elapsedSec * 1000).toISOString(),
          ended_at: new Date(now).toISOString(),
        });

        if (res.error) {
          this.saveError.set(res.error);
          return;
        }
      }

      this.statusMessage.set(this.i18n.t().fiveMin.freeSaved);
      this.resetInternal();
    } finally {
      this.saving.set(false);
    }
  }

  clearMessage(): void {
    this.statusMessage.set(null);
  }

  private async recordFiveMinCompleted(continuedAfter: boolean): Promise<boolean> {
    const now = Date.now();
    const startedAtMs = this.countdownStartMs ?? now - FIVE_MIN_SEC * 1000;

    const res = await this.sessions.recordSession({
      task_id: this.taskId(),
      session_type: 'five_min_rule',
      target_duration_sec: FIVE_MIN_SEC,
      actual_duration_sec: FIVE_MIN_SEC,
      paused_duration_sec: this.pausedAccumulatedSec,
      status: 'completed',
      continued_after: continuedAfter,
      started_at: new Date(startedAtMs).toISOString(),
      ended_at: new Date(now).toISOString(),
    });

    if (res.error) {
      this.saveError.set(res.error);
      return false;
    }
    return true;
  }

  private startTicking(): void {
    if (typeof window === 'undefined' || this.tickHandle !== null) return;
    this.tickHandle = window.setInterval(() => {
      const now = Date.now();
      if (this.stage() === 'running') {
        this.syncCountdown(now);
        if (this.remainingSec() <= 0) {
          this.enterDecisionStage();
        }
      } else if (this.stage() === 'free_running') {
        this.syncFree(now);
      }
    }, 250);
  }

  private stopTicking(): void {
    if (typeof window !== 'undefined' && this.tickHandle !== null) {
      window.clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
  }

  private syncCountdown(now: number): void {
    if (this.countdownEndMs === null) return;
    this.remainingSec.set(Math.max(0, (this.countdownEndMs - now) / 1000));
  }

  private syncFree(now: number): void {
    if (this.freeActiveStartedAtMs === null) return;
    this.freeElapsedSec.set(Math.max(0, (now - this.freeActiveStartedAtMs) / 1000));
  }

  private enterDecisionStage(): void {
    this.stopTicking();
    this.remainingSec.set(0);
    this.countdownEndMs = null;
    this.stage.set('decision');
    this.persist();

    const prefs = this.userData.preferences();
    const f = this.i18n.t().fiveMin;
    if (prefs?.sound_enabled ?? true) {
      this.alerts.playChime();
    }
    if (prefs?.notifications_enabled ?? false) {
      this.alerts.showNotification(f.notifTitle, f.notifBody);
    }
  }

  private resetInternal(): void {
    this.stopTicking();
    this.clearStorage();
    this.stage.set('setup');
    this.taskId.set(null);
    this.taskTitle.set(null);
    this.remainingSec.set(FIVE_MIN_SEC);
    this.freeElapsedSec.set(0);
    this.countdownStartMs = null;
    this.countdownEndMs = null;
    this.pausedAtMs = null;
    this.pausedAccumulatedSec = 0;
    this.freeStartMs = null;
    this.freeActiveStartedAtMs = null;
    this.freePausedAtMs = null;
    this.freePausedAccumulatedSec = 0;
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return;
    const snapshot: PersistedFiveMinState = {
      stage: this.stage(),
      taskId: this.taskId(),
      taskTitle: this.taskTitle(),
      countdownStartMs: this.countdownStartMs,
      countdownEndMs: this.countdownEndMs,
      remainingSec: this.remainingSec(),
      pausedAtMs: this.pausedAtMs,
      pausedAccumulatedSec: this.pausedAccumulatedSec,
      freeStartMs: this.freeStartMs,
      freeActiveStartedAtMs: this.freeActiveStartedAtMs,
      freeElapsedSec: this.freeElapsedSec(),
      freePausedAtMs: this.freePausedAtMs,
      freePausedAccumulatedSec: this.freePausedAccumulatedSec,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  }

  private clearStorage(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  private restoreFromStorage(): void {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    try {
      const saved = JSON.parse(raw) as PersistedFiveMinState;
      this.taskId.set(saved.taskId ?? null);
      this.taskTitle.set(saved.taskTitle ?? null);
      this.countdownStartMs = saved.countdownStartMs ?? null;
      this.countdownEndMs = saved.countdownEndMs ?? null;
      this.pausedAtMs = saved.pausedAtMs ?? null;
      this.pausedAccumulatedSec = saved.pausedAccumulatedSec ?? 0;
      this.freeStartMs = saved.freeStartMs ?? null;
      this.freeActiveStartedAtMs = saved.freeActiveStartedAtMs ?? null;
      this.freePausedAtMs = saved.freePausedAtMs ?? null;
      this.freePausedAccumulatedSec = saved.freePausedAccumulatedSec ?? 0;

      if (saved.stage === 'running' && saved.countdownEndMs !== null) {
        const left = Math.max(0, (saved.countdownEndMs - Date.now()) / 1000);
        this.remainingSec.set(left);
        if (left <= 0) {
          this.stage.set('decision');
        } else {
          this.stage.set('running');
          this.startTicking();
        }
      } else if (saved.stage === 'paused') {
        this.remainingSec.set(saved.remainingSec ?? FIVE_MIN_SEC);
        this.stage.set('paused');
      } else if (saved.stage === 'decision') {
        this.remainingSec.set(0);
        this.stage.set('decision');
      } else if (saved.stage === 'free_running' && saved.freeActiveStartedAtMs !== null) {
        this.freeElapsedSec.set(Math.max(0, (Date.now() - saved.freeActiveStartedAtMs) / 1000));
        this.stage.set('free_running');
        this.startTicking();
      } else if (saved.stage === 'free_paused') {
        this.freeElapsedSec.set(saved.freeElapsedSec ?? 0);
        this.stage.set('free_paused');
      }
    } catch {
      this.clearStorage();
    }
  }
}
