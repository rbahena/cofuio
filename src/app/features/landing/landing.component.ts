import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { AuthService } from '../../core/auth/auth.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { LangToggleComponent } from '../../shared/components/lang-toggle/lang-toggle.component';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, LogoComponent, LangToggleComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss',
})
export class LandingComponent {
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  readonly previewMode = signal<'pomodoro' | 'five'>('pomodoro');

  setPreviewMode(mode: 'pomodoro' | 'five'): void {
    this.previewMode.set(mode);
  }
}
