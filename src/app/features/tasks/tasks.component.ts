import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { Task } from '../../core/models/database.types';
import { SessionsService } from '../../core/sessions/sessions.service';
import { TasksService } from '../../core/tasks/tasks.service';
import { PomodoroService } from '../pomodoro/pomodoro.service';
import { WorkspaceHeaderComponent } from '../workspace/workspace-header.component';

type TaskFilter = 'all' | 'pending' | 'completed';

@Component({
  selector: 'app-tasks',
  imports: [FormsModule, RouterLink, WorkspaceHeaderComponent],
  templateUrl: './tasks.component.html',
  styleUrl: './tasks.component.scss',
})
export class TasksComponent {
  readonly i18n = inject(I18nService);
  readonly tasksService = inject(TasksService);
  readonly sessionsService = inject(SessionsService);
  private readonly pomodoro = inject(PomodoroService);
  private readonly router = inject(Router);

  readonly filter = signal<TaskFilter>('pending');
  readonly newTitle = signal('');
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly editingId = signal<string | null>(null);
  readonly editingTitle = signal('');

  readonly filteredTasks = computed(() => {
    const f = this.filter();
    if (f === 'pending') return this.tasksService.pendingTasks();
    if (f === 'completed') return this.tasksService.completedTasks();
    return this.tasksService.tasks();
  });

  readonly emptyMessage = computed(() => {
    const t = this.i18n.t().tasks;
    if (this.filter() === 'pending') return t.emptyPending;
    if (this.filter() === 'completed') return t.emptyCompleted;
    return t.emptyAll;
  });

  taskFocusedLabel(taskId: string): string | null {
    const sec = this.sessionsService.focusedSecondsByTask()[taskId] ?? 0;
    if (sec < 30) return null;
    const mins = Math.round(sec / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
  }

  async onAdd(): Promise<void> {
    this.errorMessage.set(null);
    const trimmed = this.newTitle().trim();
    if (!trimmed || trimmed.length > 200) {
      this.errorMessage.set(this.i18n.t().tasks.invalidTitle);
      return;
    }

    this.submitting.set(true);
    try {
      const res = await this.tasksService.addTask(trimmed);
      if (res.error) {
        this.errorMessage.set(
          res.error === 'INVALID_TITLE' ? this.i18n.t().tasks.invalidTitle : res.error,
        );
        return;
      }
      this.newTitle.set('');
    } finally {
      this.submitting.set(false);
    }
  }

  startEdit(task: Task): void {
    this.errorMessage.set(null);
    this.editingId.set(task.id);
    this.editingTitle.set(task.title);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.editingTitle.set('');
  }

  async saveEdit(taskId: string): Promise<void> {
    this.errorMessage.set(null);
    const trimmed = this.editingTitle().trim();
    if (!trimmed || trimmed.length > 200) {
      this.errorMessage.set(this.i18n.t().tasks.invalidTitle);
      return;
    }

    const res = await this.tasksService.updateTaskTitle(taskId, trimmed);
    if (res.error) {
      this.errorMessage.set(
        res.error === 'INVALID_TITLE' ? this.i18n.t().tasks.invalidTitle : res.error,
      );
      return;
    }
    this.cancelEdit();
  }

  async onToggle(task: Task): Promise<void> {
    this.errorMessage.set(null);
    const res = await this.tasksService.toggleTask(task);
    if (res.error) {
      this.errorMessage.set(res.error);
    }
  }

  async onDelete(taskId: string): Promise<void> {
    this.errorMessage.set(null);
    const res = await this.tasksService.deleteTask(taskId);
    if (res.error) {
      this.errorMessage.set(res.error);
    }
    if (this.editingId() === taskId) {
      this.cancelEdit();
    }
  }

  async onFocusTask(taskId: string): Promise<void> {
    this.pomodoro.startFocusWithTask(taskId);
    await this.router.navigate(['/app/pomodoro']);
  }
}
