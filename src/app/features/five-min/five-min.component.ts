import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { SessionsService } from '../../core/sessions/sessions.service';
import { TasksService } from '../../core/tasks/tasks.service';
import { WorkspaceHeaderComponent } from '../workspace/workspace-header.component';
import { FiveMinService } from './five-min.service';

const RING_RADIUS = 104;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-five-min',
  imports: [FormsModule, RouterLink, WorkspaceHeaderComponent],
  templateUrl: './five-min.component.html',
  styleUrl: './five-min.component.scss',
})
export class FiveMinComponent {
  readonly i18n = inject(I18nService);
  readonly fiveMin = inject(FiveMinService);
  readonly tasksService = inject(TasksService);
  readonly sessionsService = inject(SessionsService);
  private readonly router = inject(Router);

  readonly ringCircumference = RING_CIRCUMFERENCE;
  readonly newTaskTitle = signal('');
  readonly selectedTaskId = signal('');
  readonly starting = signal(false);

  readonly dashOffset = computed(() => RING_CIRCUMFERENCE * (1 - this.fiveMin.progress()));

  readonly isFreeMode = computed(
    () => this.fiveMin.stage() === 'free_running' || this.fiveMin.stage() === 'free_paused',
  );

  async onStart(): Promise<void> {
    this.starting.set(true);
    try {
      const typed = this.newTaskTitle().trim();
      if (typed) {
        const res = await this.tasksService.addTask(typed);
        if (!res.error && res.data) {
          this.newTaskTitle.set('');
          this.selectedTaskId.set('');
          this.fiveMin.start(res.data.id, res.data.title);
          return;
        }
        // Fallback: still start the 5-minute block with the typed intention label.
        this.newTaskTitle.set('');
        this.fiveMin.start(null, typed);
        return;
      }

      const id = this.selectedTaskId();
      const existing = id
        ? this.tasksService.pendingTasks().find((t) => t.id === id) ?? null
        : null;
      this.fiveMin.start(existing?.id ?? null, existing?.title ?? null);
    } finally {
      this.starting.set(false);
    }
  }

  onTogglePause(): void {
    const s = this.fiveMin.stage();
    if (s === 'running' || s === 'free_running') {
      this.fiveMin.pause();
    } else if (s === 'paused' || s === 'free_paused') {
      this.fiveMin.resume();
    }
  }

  onCancel(): void {
    void this.fiveMin.cancel();
  }

  async onContinuePomodoro(): Promise<void> {
    const ok = await this.fiveMin.chooseContinuePomodoro();
    if (ok) {
      await this.router.navigate(['/app/pomodoro']);
    }
  }

  onContinueFree(): void {
    void this.fiveMin.chooseContinueFree();
  }

  onStopAndLog(): void {
    void this.fiveMin.chooseStopAndLog();
  }

  onFinishFree(): void {
    void this.fiveMin.finishFreeSession();
  }
}
