import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { SessionsService } from '../../core/sessions/sessions.service';
import { TasksService } from '../../core/tasks/tasks.service';
import { WorkspaceHeaderComponent } from '../workspace/workspace-header.component';
import { PomodoroPhase, PomodoroService } from './pomodoro.service';

const RING_RADIUS = 112;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-pomodoro',
  imports: [FormsModule, RouterLink, WorkspaceHeaderComponent],
  templateUrl: './pomodoro.component.html',
  styleUrl: './pomodoro.component.scss',
})
export class PomodoroComponent {
  readonly i18n = inject(I18nService);
  readonly pomodoro = inject(PomodoroService);
  readonly tasksService = inject(TasksService);
  readonly sessionsService = inject(SessionsService);

  readonly ringCircumference = RING_CIRCUMFERENCE;

  readonly dashOffset = computed(() => {
    const progress = this.pomodoro.progress();
    return RING_CIRCUMFERENCE * (1 - progress);
  });

  readonly cycleDots = computed(() => {
    const total = this.pomodoro.cyclesBeforeLongBreak();
    const completedMod = this.pomodoro.completedFocusCycles() % total;
    const isFullBreak =
      this.pomodoro.phase() === 'long_break' && this.pomodoro.completedFocusCycles() > 0;
    return Array.from({ length: total }, (_, i) => isFullBreak || i < completedMod);
  });

  selectPhase(phase: PomodoroPhase): void {
    void this.pomodoro.selectPhase(phase);
  }

  onTaskChange(taskId: string): void {
    this.pomodoro.selectTask(taskId || null);
  }

  onPrimaryAction(): void {
    if (this.pomodoro.status() === 'running') {
      this.pomodoro.pause();
    } else {
      this.pomodoro.start();
    }
  }

  onReset(): void {
    void this.pomodoro.reset();
  }

  onSkip(): void {
    void this.pomodoro.skipPhase();
  }
}
