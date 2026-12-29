import { Component, input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <span class="logo" [class.logo-sm]="size() === 'sm'">
      <svg
        class="logo-mark"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M21.5 14a7.5 7.5 0 1 1-2.6-5.7"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
        />
        <circle cx="20.4" cy="9.2" r="2.1" class="logo-dot" />
      </svg>
      <span class="logo-word">cofuio</span>
    </span>
  `,
  styles: `
    .logo {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--text);
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 20px;
      letter-spacing: -0.04em;
      line-height: 1;
      user-select: none;
    }

    .logo-mark {
      width: 26px;
      height: 26px;
      color: var(--sage);
      flex-shrink: 0;
    }

    .logo-dot {
      fill: var(--amber);
    }

    .logo-sm {
      font-size: 17px;
      gap: 7px;

      .logo-mark {
        width: 22px;
        height: 22px;
      }
    }
  `,
})
export class LogoComponent {
  readonly size = input<'sm' | 'md'>('md');
}
