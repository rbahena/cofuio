import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { logDevError } from '../errors/log-dev-error';
import { I18nService } from '../i18n/i18n.service';
import { SupabaseService } from '../supabase/supabase.service';
import { Task } from '../models/database.types';

export interface TaskResult {
  data?: Task | null;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly supabase = inject(SupabaseService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);

  readonly tasks = signal<Task[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly pendingTasks = computed(() =>
    this.tasks().filter((t) => t.status === 'pending'),
  );
  readonly completedTasks = computed(() =>
    this.tasks().filter((t) => t.status === 'completed'),
  );

  private loadedUserId: string | null = null;

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user) {
        this.tasks.set([]);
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
        .from('tasks')
        .select('*')
        .eq('user_id', id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        logDevError('tasks:load', error.message);
        this.error.set(this.i18n.t().auth.genericError);
        return;
      }

      this.tasks.set((data ?? []) as Task[]);
      this.loadedUserId = id;
    } finally {
      this.loading.set(false);
    }
  }

  async addTask(title: string): Promise<TaskResult> {
    const client = this.supabase.client;
    const userId = this.auth.user()?.id;
    const trimmed = title.trim();

    if (!client || !userId) {
      return { error: 'Not authenticated' };
    }
    if (!trimmed || trimmed.length > 200) {
      return { error: 'INVALID_TITLE' };
    }

    const { data, error } = await client
      .from('tasks')
      .insert({
        user_id: userId,
        title: trimmed,
        status: 'pending',
      })
      .select('*')
      .single();

    if (error) {
      logDevError('tasks:mutation', error.message);
      return { error: this.i18n.t().auth.genericError };
    }

    const created = data as Task;
    this.tasks.update((list) => [created, ...list]);
    return { data: created, error: null };
  }

  async toggleTask(task: Task): Promise<TaskResult> {
    const client = this.supabase.client;
    if (!client) {
      return { error: 'Not authenticated' };
    }

    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    const nextCompletedAt = nextStatus === 'completed' ? new Date().toISOString() : null;

    const { data, error } = await client
      .from('tasks')
      .update({
        status: nextStatus,
        completed_at: nextCompletedAt,
      })
      .eq('id', task.id)
      .select('*')
      .single();

    if (error) {
      logDevError('tasks:mutation', error.message);
      return { error: this.i18n.t().auth.genericError };
    }

    const updated = data as Task;
    this.tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
    return { error: null };
  }

  async updateTaskTitle(taskId: string, title: string): Promise<TaskResult> {
    const client = this.supabase.client;
    const trimmed = title.trim();

    if (!client) {
      return { error: 'Not authenticated' };
    }
    if (!trimmed || trimmed.length > 200) {
      return { error: 'INVALID_TITLE' };
    }

    const { data, error } = await client
      .from('tasks')
      .update({ title: trimmed })
      .eq('id', taskId)
      .select('*')
      .single();

    if (error) {
      logDevError('tasks:mutation', error.message);
      return { error: this.i18n.t().auth.genericError };
    }

    const updated = data as Task;
    this.tasks.update((list) => list.map((t) => (t.id === updated.id ? updated : t)));
    return { data: updated, error: null };
  }

  async deleteTask(taskId: string): Promise<TaskResult> {
    const client = this.supabase.client;
    if (!client) {
      return { error: 'Not authenticated' };
    }

    const { error } = await client.from('tasks').delete().eq('id', taskId);
    if (error) {
      logDevError('tasks:mutation', error.message);
      return { error: this.i18n.t().auth.genericError };
    }

    this.tasks.update((list) => list.filter((t) => t.id !== taskId));
    return { error: null };
  }
}
