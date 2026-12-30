import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { FocusSession, SessionType } from '../../core/models/database.types';
import { SessionsService } from '../../core/sessions/sessions.service';
import { TasksService } from '../../core/tasks/tasks.service';
import { WorkspaceHeaderComponent } from '../workspace/workspace-header.component';

type HistoryFilter = 'all' | SessionType;

@Component({
  selector: 'app-history',
  imports: [RouterLink, WorkspaceHeaderComponent],
  templateUrl: './history.component.html',
  styleUrl: './history.component.scss',
})
export class HistoryComponent {
  readonly i18n = inject(I18nService);
  readonly sessionsService = inject(SessionsService);
  private readonly tasksService = inject(TasksService);

  readonly filter = signal<HistoryFilter>('all');

  readonly weekly = this.sessionsService.weeklySummary;
  readonly today = this.sessionsService.dailySummary;

  readonly todayCompletedCount = computed(
    () => this.sessionsService.todaySessions().filter((s) => s.status === 'completed').length,
  );

  readonly maxBarMinutes = computed(() => {
    const max = Math.max(...this.weekly().dailyBars.map((b) => b.focusedMinutes), 0);
    return max > 0 ? max : 1;
  });

  readonly filteredSessions = computed(() => {
    const f = this.filter();
    const list = this.sessionsService.recentSessions();
    if (f === 'all') return list;
    return list.filter((s) => s.session_type === f);
  });

  private readonly taskTitleMap = computed(() => {
    const map: Record<string, string> = {};
    for (const task of this.tasksService.tasks()) {
      map[task.id] = task.title;
    }
    return map;
  });

  barHeightPercent(minutes: number): number {
    if (minutes <= 0) return 4;
    return Math.max(10, Math.round((minutes / this.maxBarMinutes()) * 100));
  }

  taskName(session: FocusSession): string {
    if (!session.task_id) return this.i18n.t().history.noTask;
    return this.taskTitleMap()[session.task_id] ?? this.i18n.t().history.noTask;
  }

  techniqueLabel(type: SessionType): string {
    const h = this.i18n.t().history;
    if (type === 'pomodoro') return h.filterPomodoro;
    if (type === 'five_min_rule') return h.filterFiveMin;
    return h.filterFree;
  }

  statusLabel(session: FocusSession): string {
    const h = this.i18n.t().history;
    return session.status === 'completed' ? h.statusCompleted : h.statusCancelled;
  }

  formatMinutes(minutes: number): string {
    if (minutes < 60) return `${minutes}m`;
    const hrs = Math.floor(minutes / 60);
    const rem = minutes % 60;
    return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
  }

  formatDurationSec(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    if (mins === 0) return `${secs}s`;
    if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return remMins ? `${hrs}h ${remMins}m` : `${hrs}h`;
  }

  formatDate(iso: string): string {
    const locale = this.i18n.lang() === 'es' ? 'es-MX' : 'en-US';
    const tz = this.sessionsService.activeTimezone();
    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone: tz,
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16).replace('T', ' ');
    }
  }

  onRefresh(): void {
    void this.sessionsService.load();
  }
}
