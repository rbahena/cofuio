import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserDataService } from '../../core/user/user-data.service';
import { WorkspaceHeaderComponent } from './workspace-header.component';

@Component({
  selector: 'app-workspace',
  imports: [RouterLink, WorkspaceHeaderComponent],
  template: `
    <div class="ws">
      <app-workspace-header />

      <main class="container ws-main">
        <div class="ws-head">
          <span class="badge badge-sage">{{ i18n.t().appShell.comingNextBadge }}</span>
          <h1>{{ greetingText() }}</h1>
          <p>{{ i18n.t().appShell.workspaceTitle }}</p>
        </div>

        <div class="ws-grid">
          <article class="card ws-card">
            <span class="accent-bar sage"></span>
            <h2>{{ i18n.t().appShell.pomodoroCardTitle }}</h2>
            <p>{{ i18n.t().appShell.pomodoroCardBody }}</p>
          </article>
          <article class="card ws-card">
            <span class="accent-bar amber"></span>
            <h2>{{ i18n.t().appShell.fiveMinCardTitle }}</h2>
            <p>{{ i18n.t().appShell.fiveMinCardBody }}</p>
          </article>
          <article class="card ws-card">
            <span class="accent-bar neutral"></span>
            <h2>{{ i18n.t().appShell.tasksCardTitle }}</h2>
            <p>{{ i18n.t().appShell.tasksCardBody }}</p>
          </article>
          <article class="card ws-card">
            <span class="accent-bar neutral"></span>
            <h2>{{ i18n.t().appShell.historyCardTitle }}</h2>
            <p>{{ i18n.t().appShell.historyCardBody }}</p>
          </article>
          <a routerLink="/app/settings" class="card ws-card ws-card-link">
            <span class="accent-bar sage"></span>
            <h2>{{ i18n.t().appShell.settingsCardTitle }}</h2>
            <p>{{ i18n.t().appShell.settingsCardBody }}</p>
          </a>
        </div>
      </main>
    </div>
  `,
  styles: `
    .ws {
      min-height: 100vh;
    }

    .ws-main {
      padding: 48px 24px 72px;
    }

    .ws-head {
      margin-bottom: 32px;

      h1 {
        margin-top: 14px;
        font-size: 32px;
      }

      p {
        margin-top: 6px;
        color: var(--text-secondary);
      }
    }

    .ws-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
    }

    .ws-card {
      padding: 26px;

      h2 {
        margin-top: 14px;
        font-size: 19px;
      }

      p {
        margin-top: 8px;
        font-size: 14.5px;
        color: var(--text-secondary);
      }
    }

    .ws-card-link {
      transition: border-color 0.16s ease, box-shadow 0.16s ease;

      &:hover {
        border-color: var(--sage-border);
        box-shadow: var(--shadow-sm);
      }
    }

    .accent-bar {
      display: block;
      width: 36px;
      height: 4px;
      border-radius: 4px;

      &.sage {
        background: var(--sage);
      }
      &.amber {
        background: var(--amber);
      }
      &.neutral {
        background: var(--border-strong);
      }
    }

    @media (max-width: 720px) {
      .ws-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class WorkspaceComponent {
  readonly i18n = inject(I18nService);
  private readonly userData = inject(UserDataService);

  readonly greetingText = computed(() => {
    const name = this.userData.profile()?.display_name?.trim();
    const base = this.i18n.t().appShell.greeting;
    return name ? `${name} — ${base}` : base;
  });
}
