import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserDataService } from '../../core/user/user-data.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { LangToggleComponent } from '../../shared/components/lang-toggle/lang-toggle.component';

@Component({
  selector: 'app-workspace-header',
  imports: [RouterLink, RouterLinkActive, LogoComponent, LangToggleComponent],
  template: `
    <header class="ws-header">
      <div class="container ws-nav">
        <div class="ws-left">
          <a routerLink="/app" class="ws-brand"><app-logo size="sm" /></a>
          <nav class="ws-links" aria-label="Workspace">
            <a
              routerLink="/app"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
            >
              {{ i18n.t().appShell.navDashboard }}
            </a>
            <a routerLink="/app/pomodoro" routerLinkActive="active">
              {{ i18n.t().appShell.navPomodoro }}
            </a>
            <a routerLink="/app/settings" routerLinkActive="active">
              {{ i18n.t().appShell.navSettings }}
            </a>
          </nav>
        </div>

        <div class="ws-actions">
          <span class="ws-user">{{ userData.profile()?.display_name || auth.user()?.email }}</span>
          <app-lang-toggle />
          <button type="button" class="btn btn-secondary btn-sm" (click)="logout()">
            {{ i18n.t().appShell.signOut }}
          </button>
        </div>
      </div>
    </header>
  `,
  styles: `
    .ws-header {
      position: sticky;
      top: 0;
      z-index: 20;
      border-bottom: 1px solid var(--border);
      background: rgba(255, 255, 255, 0.94);
      backdrop-filter: blur(10px);
    }

    .ws-nav {
      height: 64px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .ws-left {
      display: flex;
      align-items: center;
      gap: 28px;
    }

    .ws-links {
      display: flex;
      align-items: center;
      gap: 6px;

      a {
        padding: 6px 12px;
        border-radius: var(--radius-sm);
        font-size: 14px;
        font-weight: 500;
        color: var(--text-secondary);
        transition: background-color 0.15s ease, color 0.15s ease;

        &:hover {
          color: var(--text);
          background: var(--surface-muted);
        }

        &.active {
          color: var(--sage);
          background: var(--sage-soft);
        }
      }
    }

    .ws-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .ws-user {
      font-size: 13px;
      color: var(--text-secondary);
      max-width: 180px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    @media (max-width: 680px) {
      .ws-left {
        gap: 12px;
      }
      .ws-user {
        display: none;
      }
    }
  `,
})
export class WorkspaceHeaderComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);
  readonly userData = inject(UserDataService);
  private readonly router = inject(Router);

  async logout(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigate(['/']);
  }
}
