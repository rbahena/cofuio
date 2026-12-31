import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { AlertsService } from '../../core/focus/alerts.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { SessionsService } from '../../core/sessions/sessions.service';
import { UserDataService } from '../../core/user/user-data.service';

export type PomodoroPhase = 'focus' | 'short_break' | 'long_break';
export type TimerStatus = 'idle' | 'running' | 'paused';

interface PersistedPomodoroState {
  phase: PomodoroPhase;
  status: TimerStatus;
  targetSec: number;
  remainingSec: number;
  endAtMs: number | null;
  sessionStartedAtMs: number | null;
  pausedAtMs: number | null;
  pausedAccumulatedSec: number;
  completedFocusCycles: number;
  selectedTaskId: string | null;
}

const STORAGE_KEY = 'cofuio_pomodoro_state';
const MIN_CANCEL_LOG_SEC = 15;

@Injectable({ providedIn: 'root' })
export class PomodoroService {
  private readonly auth = inject(AuthService);
  private readonly userData = inject(UserDataService);
  private readonly sessions = inject(SessionsService);
  private readonly alerts = inject(AlertsService);
  private readonly i18n = inject(I18nService);

  readonly phase = signal<PomodoroPhase>('focus');
  readonly status = signal<TimerStatus>('idle');
  readonly targetSec = signal(25 * 60);
  readonly remainingSec = signal(25 * 60);
  readonly completedFocusCycles = signal(0);
  readonly selectedTaskId = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);

  readonly cyclesBeforeLongBreak = computed(
    () => this.userData.preferences()?.cycles_before_long_break ?? 4,
  );

  readonly currentCycleNumber = computed(() => {
    const total = this.cyclesBeforeLongBreak();
    const completed = this.completedFocusCycles();
    if (this.phase() === 'focus') {
      return (completed % total) + 1;
    }
    return completed % total === 0 && completed > 0 ? total : completed % total;
  });

  readonly progress = computed(() => {
    const target = this.targetSec();
    if (target <= 0) return 0;
    const elapsed = Math.min(target, Math.max(0, target - this.remainingSec()));
    return elapsed / target;
  });

  readonly formattedTime = computed(() => {
    const total = Math.max(0, Math.ceil(this.remainingSec()));
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  });

  private endAtMs: number | null = null;
  private sessionStartedAtMs: number | null = null;
  private pausedAtMs: number | null = null;
  private pausedAccumulatedSec = 0;
  private tickHandle: number | null = null;
  private hasHydrated = false;
  private handlingCompletion = false;

  constructor() {
    this.restoreFromStorage();

    // Update idle duration when user preferences load or change.
    effect(() => {
      const prefs = this.userData.preferences();
      if (!prefs) return;
      if (this.status() === 'idle' && !this.hasHydrated) {
        const sec = this.durationForPhase(this.phase());
        this.targetSec.set(sec);
        this.remainingSec.set(sec);
      }
      this.hasHydrated = false;
    });

    // Update document title while running so users can glance at their tab.
    effect(() => {
      if (typeof document === 'undefined') return;
      const status = this.status();
      const time = this.formattedTime();
      if (status === 'running') {
        document.title = `${time} · cofuio`;
      } else {
        document.title = this.i18n.t().meta.title;
      }
    });

    // Clear active and persisted timer state on sign-out (wait for initial session check).
    effect(() => {
      if (this.auth.initialized() && !this.auth.user()) {
        this.stopTicking();
        this.clearStorage();
        this.phase.set('focus');
        this.status.set('idle');
        this.completedFocusCycles.set(0);
        this.selectedTaskId.set(null);
        this.statusMessage.set(null);
        this.saveError.set(null);
        this.endAtMs = null;
        this.sessionStartedAtMs = null;
        this.pausedAtMs = null;
        this.pausedAccumulatedSec = 0;
      }
    });
  }

  selectTask(taskId: string | null): void {
    this.selectedTaskId.set(taskId || null);
    this.persist();
  }

  async selectPhase(nextPhase: PomodoroPhase): Promise<void> {
    if (this.phase() === nextPhase && this.status() === 'idle') {
      return;
    }
    await this.recordCancelledIfNeeded();
    this.switchPhase(nextPhase, false);
    this.statusMessage.set(null);
  }

  start(): void {
    this.statusMessage.set(null);
    this.saveError.set(null);

    if (this.status() === 'running') return;

    const now = Date.now();
    if (this.status() === 'idle') {
      const duration = this.durationForPhase(this.phase());
      this.targetSec.set(duration);
      this.remainingSec.set(duration);
      this.sessionStartedAtMs = now;
      this.pausedAccumulatedSec = 0;
      this.pausedAtMs = null;
      this.endAtMs = now + duration * 1000;
    } else if (this.status() === 'paused') {
      if (this.pausedAtMs !== null) {
        this.pausedAccumulatedSec += Math.max(0, Math.round((now - this.pausedAtMs) / 1000));
        this.pausedAtMs = null;
      }
      this.endAtMs = now + this.remainingSec() * 1000;
    }

    this.status.set('running');
    this.startTicking();
    this.persist();
  }

  /**
   * Used by the 5-Minute Rule view to chain straight into a Pomodoro focus block.
   */
  startFocusWithTask(taskId: string | null): void {
    this.stopTicking();
    this.phase.set('focus');
    this.selectedTaskId.set(taskId || null);
    this.status.set('idle');
    this.start();
  }

  pause(): void {
    if (this.status() !== 'running') return;
    const now = Date.now();
    this.syncRemaining(now);
    this.endAtMs = null;
    this.pausedAtMs = now;
    this.status.set('paused');
    this.stopTicking();
    this.persist();
  }

  async reset(): Promise<void> {
    this.stopTicking();
    await this.recordCancelledIfNeeded();
    const duration = this.durationForPhase(this.phase());
    this.targetSec.set(duration);
    this.remainingSec.set(duration);
    this.endAtMs = null;
    this.sessionStartedAtMs = null;
    this.pausedAtMs = null;
    this.pausedAccumulatedSec = 0;
    this.status.set('idle');
    this.persist();
  }

  async skipPhase(): Promise<void> {
    this.stopTicking();
    await this.recordCancelledIfNeeded();
    const next = this.nextPhaseAfterCurrent(false);
    this.switchPhase(next, false);
    this.statusMessage.set(null);
  }

  clearMessage(): void {
    this.statusMessage.set(null);
  }

  private durationForPhase(phase: PomodoroPhase): number {
    const prefs = this.userData.preferences();
    if (phase === 'short_break') {
      return (prefs?.short_break_min ?? 5) * 60;
    }
    if (phase === 'long_break') {
      return (prefs?.long_break_min ?? 15) * 60;
    }
    return (prefs?.pomodoro_min ?? 25) * 60;
  }

  private nextPhaseAfterCurrent(countCompletedFocus: boolean): PomodoroPhase {
    if (this.phase() === 'focus') {
      const totalCycles = this.cyclesBeforeLongBreak();
      const cycles = countCompletedFocus
        ? this.completedFocusCycles()
        : this.completedFocusCycles();
      return cycles > 0 && cycles % totalCycles === 0 ? 'long_break' : 'short_break';
    }
    return 'focus';
  }

  private switchPhase(nextPhase: PomodoroPhase, autoStart: boolean): void {
    this.stopTicking();
    const duration = this.durationForPhase(nextPhase);
    this.phase.set(nextPhase);
    this.targetSec.set(duration);
    this.remainingSec.set(duration);
    this.endAtMs = null;
    this.sessionStartedAtMs = null;
    this.pausedAtMs = null;
    this.pausedAccumulatedSec = 0;
    this.status.set('idle');
    this.persist();

    if (autoStart) {
      this.start();
    }
  }

  private startTicking(): void {
    if (typeof window === 'undefined' || this.tickHandle !== null) {
      return;
    }
    this.tickHandle = window.setInterval(() => {
      const now = Date.now();
      this.syncRemaining(now);
      if (this.remainingSec() <= 0) {
        void this.handlePhaseComplete();
      }
    }, 250);
  }

  private stopTicking(): void {
    if (typeof window !== 'undefined' && this.tickHandle !== null) {
      window.clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
  }

  private syncRemaining(now: number): void {
    if (this.endAtMs === null) return;
    const left = Math.max(0, (this.endAtMs - now) / 1000);
    this.remainingSec.set(left);
  }

  private async handlePhaseComplete(): Promise<void> {
    if (this.handlingCompletion) return;
    this.handlingCompletion = true;
    this.stopTicking();

    try {
      const finishedPhase = this.phase();
      const targetSec = this.targetSec();
      const startedAtMs = this.sessionStartedAtMs ?? Date.now() - targetSec * 1000;
      const endedAtIso = new Date().toISOString();
      const prefs = this.userData.preferences();
      const p = this.i18n.t().pomodoro;

      if (finishedPhase === 'focus') {
        const res = await this.sessions.recordSession({
          task_id: this.selectedTaskId(),
          session_type: 'pomodoro',
          target_duration_sec: targetSec,
          actual_duration_sec: targetSec,
          paused_duration_sec: this.pausedAccumulatedSec,
          status: 'completed',
          started_at: new Date(startedAtMs).toISOString(),
          ended_at: endedAtIso,
        });

        if (res.error) {
          this.saveError.set(res.error);
        }

        this.completedFocusCycles.update((c) => c + 1);
        const nextBreak = this.nextPhaseAfterCurrent(true);
        const autoBreak = prefs?.auto_start_break ?? false;

        this.triggerAlerts(
          p.notifFocusDoneTitle,
          nextBreak === 'long_break' ? p.notifLongBreakBody : p.notifShortBreakBody,
        );
        this.statusMessage.set(
          nextBreak === 'long_break' ? p.focusDoneLongBreak : p.focusDoneShortBreak,
        );
        this.switchPhase(nextBreak, autoBreak);
      } else {
        this.triggerAlerts(p.notifBreakDoneTitle, p.notifBreakDoneBody);
        this.statusMessage.set(p.breakDoneMessage);
        this.switchPhase('focus', false);
      }
    } finally {
      this.handlingCompletion = false;
    }
  }

  private async recordCancelledIfNeeded(): Promise<void> {
    if (this.phase() !== 'focus' || this.status() === 'idle') {
      return;
    }

    const now = Date.now();
    if (this.status() === 'running') {
      this.syncRemaining(now);
    }

    const elapsedSec = Math.max(0, Math.round(this.targetSec() - this.remainingSec()));
    if (elapsedSec < MIN_CANCEL_LOG_SEC) {
      return;
    }

    const pausedExtra =
      this.pausedAtMs !== null ? Math.max(0, Math.round((now - this.pausedAtMs) / 1000)) : 0;
    const startedAtMs = this.sessionStartedAtMs ?? now - elapsedSec * 1000;

    const res = await this.sessions.recordSession({
      task_id: this.selectedTaskId(),
      session_type: 'pomodoro',
      target_duration_sec: this.targetSec(),
      actual_duration_sec: elapsedSec,
      paused_duration_sec: this.pausedAccumulatedSec + pausedExtra,
      status: 'cancelled',
      started_at: new Date(startedAtMs).toISOString(),
      ended_at: new Date(now).toISOString(),
    });

    if (res.error) {
      this.saveError.set(res.error);
    } else {
      this.statusMessage.set(this.i18n.t().pomodoro.cancelledSaved);
    }
  }

  private triggerAlerts(title: string, body: string): void {
    const prefs = this.userData.preferences();
    if (prefs?.sound_enabled ?? true) {
      this.alerts.playChime();
    }
    if (prefs?.notifications_enabled ?? false) {
      this.alerts.showNotification(title, body);
    }
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return;
    const snapshot: PersistedPomodoroState = {
      phase: this.phase(),
      status: this.status(),
      targetSec: this.targetSec(),
      remainingSec: this.remainingSec(),
      endAtMs: this.endAtMs,
      sessionStartedAtMs: this.sessionStartedAtMs,
      pausedAtMs: this.pausedAtMs,
      pausedAccumulatedSec: this.pausedAccumulatedSec,
      completedFocusCycles: this.completedFocusCycles(),
      selectedTaskId: this.selectedTaskId(),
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
      const saved = JSON.parse(raw) as PersistedPomodoroState;
      this.hasHydrated = true;
      this.phase.set(saved.phase);
      this.targetSec.set(saved.targetSec);
      this.completedFocusCycles.set(saved.completedFocusCycles ?? 0);
      this.selectedTaskId.set(saved.selectedTaskId ?? null);
      this.sessionStartedAtMs = saved.sessionStartedAtMs ?? null;
      this.pausedAtMs = saved.pausedAtMs ?? null;
      this.pausedAccumulatedSec = saved.pausedAccumulatedSec ?? 0;

      if (saved.status === 'running' && saved.endAtMs !== null) {
        const left = Math.max(0, (saved.endAtMs - Date.now()) / 1000);
        this.endAtMs = saved.endAtMs;
        this.remainingSec.set(left);
        this.status.set('running');
        if (left <= 0) {
          // Defer completion until auth/session initializes cleanly.
          window.setTimeout(() => void this.handlePhaseComplete(), 300);
        } else {
          this.startTicking();
        }
      } else {
        this.endAtMs = null;
        this.remainingSec.set(saved.remainingSec ?? saved.targetSec);
        this.status.set(saved.status === 'paused' ? 'paused' : 'idle');
      }
    } catch {
      this.clearStorage();
    }
  }
}
