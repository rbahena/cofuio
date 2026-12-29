import { Component, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';

@Component({
  selector: 'app-lang-toggle',
  template: `
    <div class="lang-toggle" role="group" aria-label="Language switcher">
      <button
        type="button"
        class="lang-btn"
        [class.active]="i18n.lang() === 'en'"
        [attr.aria-pressed]="i18n.lang() === 'en'"
        (click)="i18n.setLanguage('en')"
      >
        EN
      </button>
      <button
        type="button"
        class="lang-btn"
        [class.active]="i18n.lang() === 'es'"
        [attr.aria-pressed]="i18n.lang() === 'es'"
        (click)="i18n.setLanguage('es')"
      >
        ES
      </button>
    </div>
  `,
  styles: `
    .lang-toggle {
      display: inline-flex;
      align-items: center;
      padding: 3px;
      border-radius: var(--radius-pill);
      background: var(--surface-muted);
      border: 1px solid var(--border);
      gap: 2px;
    }

    .lang-btn {
      border: 0;
      background: transparent;
      color: var(--text-muted);
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.04em;
      padding: 4px 9px;
      border-radius: var(--radius-pill);
      cursor: pointer;
      transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;

      &:hover:not(.active) {
        color: var(--text);
      }

      &.active {
        background: var(--surface);
        color: var(--text);
        box-shadow: var(--shadow-xs);
      }
    }
  `,
})
export class LangToggleComponent {
  readonly i18n = inject(I18nService);
}
