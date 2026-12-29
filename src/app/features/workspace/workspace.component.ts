import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { LangToggleComponent } from '../../shared/components/lang-toggle/lang-toggle.component';

@Component({
  selector: 'app-workspace',
  imports: [RouterLink, LogoComponent, LangToggleComponent],
  template: `
    <div class="ws">
      <header class="ws-header">
        <div class="container ws-nav">
          <a routerLink="/app"><app-logo size="sm" /></a>
          <div class="ws-actions">
            <span class="ws-email">{{ auth.user()?.email }}</span>
            <app-lang-toggle />
            <button type="button" class="btn btn-secondary btn-sm" (click)="logout()">
              {{ i18n.t().appShell.signOut }}
            </button>
          </div>
        </div>
      </header>

      <main class="container ws-main">
        <div class="ws-head">
          <span class="badge badge-sage">{{ i18n.t().appShell.comingNextBadge }}</span>
          <h1>{{ i18n.t().appShell.greeting }}</h1>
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
        </div>
      </main>
    </div>
  `,
  styles: `
    .ws {
      min-height: 100vh;
    }

    .ws-header {
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }

    .ws-nav {
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .ws-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .ws-email {
      font-size: 13px;
      color: var(--text-secondary);
    }

    .ws-main {
      padding: 56px 24px;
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
      .ws-email {
        display: none;
      }
    }
  `,
})
export class WorkspaceComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  async logout(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigate(['/']);
  }
}
