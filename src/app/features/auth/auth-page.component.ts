import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { LangToggleComponent } from '../../shared/components/lang-toggle/lang-toggle.component';

@Component({
  selector: 'app-auth-page',
  imports: [FormsModule, RouterLink, LogoComponent, LangToggleComponent],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.scss',
})
export class AuthPageComponent {
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly mode = signal<'login' | 'register'>(
    this.route.snapshot.data['mode'] === 'register' ? 'register' : 'login',
  );

  readonly name = signal('');
  readonly email = signal('');
  readonly password = signal('');
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  async onSubmit(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const email = this.email().trim();
    const password = this.password();

    if (!email || !email.includes('@') || password.length < 6) {
      this.errorMessage.set(this.i18n.t().auth.validationError);
      return;
    }

    this.submitting.set(true);
    try {
      const result =
        this.mode() === 'register'
          ? await this.auth.signUpWithEmail(email, password, this.name())
          : await this.auth.signInWithEmail(email, password);

      if (result.error) {
        this.errorMessage.set(this.mapError(result.error));
        return;
      }

      if (result.needsEmailConfirmation) {
        this.successMessage.set(this.i18n.t().auth.checkEmail);
        return;
      }

      await this.router.navigate(['/app']);
    } finally {
      this.submitting.set(false);
    }
  }

  async onGoogleAuth(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.submitting.set(true);

    try {
      const result = await this.auth.signInWithGoogle();
      if (result.error) {
        this.errorMessage.set(this.mapError(result.error));
      }
    } finally {
      this.submitting.set(false);
    }
  }

  private mapError(error: string): string {
    if (error === 'SUPABASE_NOT_CONFIGURED') {
      return this.i18n.t().auth.configNoticeBody;
    }
    return error || this.i18n.t().auth.genericError;
  }
}
