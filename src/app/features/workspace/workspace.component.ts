import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserDataService } from '../../core/user/user-data.service';
import { TasksService } from '../../core/tasks/tasks.service';
import { SessionsService } from '../../core/sessions/sessions.service';
import { FocusSession, Task } from '../../core/models/database.types';
import { WorkspaceHeaderComponent } from './workspace-header.component';

@Component({
  selector: 'app-workspace',
  imports: [FormsModule, RouterLink, WorkspaceHeaderComponent],
  templateUrl: './workspace.component.html',
  styleUrl: './workspace.component.scss',
})
export class WorkspaceComponent {
  readonly i18n = inject(I18nService);
  readonly userData = inject(UserDataService);
  readonly tasksService = inject(TasksService);
  readonly sessionsService = inject(SessionsService);

  readonly newTaskTitle = signal('');
  readonly taskSubmitting = signal(false);
  readonly taskError = signal<string | null>(null);

  readonly greetingText = computed(() => {
    const name = this.userData.profile()?.display_name?.trim();
    const d = this.i18n.t().dashboard;
    return name ? `${d.greetingNamed}, ${name}?` : d.greetingDefault;
  });

  readonly pomodoroMin = computed(() => this.userData.preferences()?.pomodoro_min ?? 25);
  readonly shortBreakMin = computed(() => this.userData.preferences()?.short_break_min ?? 5);

  readonly summary = this.sessionsService.dailySummary;
  readonly todaySessions = computed(() => this.sessionsService.todaySessions().slice(0, 5));

  async onAddTask(): Promise<void> {
    this.taskError.set(null);
    const title = this.newTaskTitle().trim();
    if (!title || title.length > 200) {
      this.taskError.set(this.i18n.t().dashboard.taskInvalid);
      return;
    }

    this.taskSubmitting.set(true);
    try {
      const result = await this.tasksService.addTask(title);
      if (result.error) {
        this.taskError.set(
          result.error === 'INVALID_TITLE'
            ? this.i18n.t().dashboard.taskInvalid
            : result.error,
        );
        return;
      }
      this.newTaskTitle.set('');
    } finally {
      this.taskSubmitting.set(false);
    }
  }

  async onToggleTask(task: Task): Promise<void> {
    this.taskError.set(null);
    const result = await this.tasksService.toggleTask(task);
    if (result.error) {
      this.taskError.set(result.error);
    }
  }

  async onDeleteTask(taskId: string): Promise<void> {
    this.taskError.set(null);
    const result = await this.tasksService.deleteTask(taskId);
    if (result.error) {
      this.taskError.set(result.error);
    }
  }

  sessionTypeLabel(session: FocusSession): string {
    const d = this.i18n.t().dashboard;
    if (session.session_type === 'pomodoro') return d.typePomodoro;
    if (session.session_type === 'five_min_rule') return d.typeFiveMin;
    return d.typeFree;
  }

  sessionStatusLabel(session: FocusSession): string {
    const d = this.i18n.t().dashboard;
    return session.status === 'completed' ? d.statusCompleted : d.statusCancelled;
  }

  formatDuration(seconds: number): string {
    const mins = Math.max(0, Math.round(seconds / 60));
    if (mins < 60) {
      return `${mins}m`;
    }
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
}
