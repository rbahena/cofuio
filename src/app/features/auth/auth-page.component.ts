import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { logDevError } from '../../core/errors/log-dev-error';
import { I18nService } from '../../core/i18n/i18n.service';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { LangToggleComponent } from '../../shared/components/lang-toggle/lang-toggle.component';

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

@Component({
  selector: 'app-auth-page',
  imports: [FormsModule, RouterLink, LogoComponent, LangToggleComponent],
  templateUrl: './auth-page.component.html',
  styleUrl: './auth-page.component.scss',
})
export class AuthPageComponent implements OnInit {
  readonly i18n = inject(I18nService);
  readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly mode = signal<AuthMode>(this.resolveMode());

  readonly email = signal('');
  readonly password = signal('');
  readonly confirmPassword = signal('');
  readonly submitting = signal(false);
  readonly checkingSession = signal(this.mode() === 'reset');
  readonly passwordUpdated = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    if (this.mode() === 'reset') {
      await this.auth.waitUntilReady();
      this.checkingSession.set(false);
    }
  }

  async onSubmit(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.mode() === 'forgot') {
      await this.handleForgotSubmit();
      return;
    }

    if (this.mode() === 'reset') {
      await this.handleResetSubmit();
      return;
    }

    const email = this.email().trim();
    const password = this.password();

    if (this.mode() === 'register') {
      if (!email || !email.includes('@') || password.length < 8 || password.length > 128) {
        this.errorMessage.set(this.i18n.t().auth.validationError);
        return;
      }
    } else if (!email || !email.includes('@') || !password) {
      this.errorMessage.set(this.i18n.t().auth.loginValidationError);
      return;
    }

    this.submitting.set(true);
    try {
      const result =
        this.mode() === 'register'
          ? await this.auth.signUpWithEmail(email, password)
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

  private async handleForgotSubmit(): Promise<void> {
    const email = this.email().trim();
    if (!email || !email.includes('@')) {
      this.errorMessage.set(this.i18n.t().auth.forgotInvalidEmail);
      return;
    }

    this.submitting.set(true);
    try {
      const result = await this.auth.requestPasswordReset(email);
      if (result.error) {
        this.errorMessage.set(this.mapError(result.error));
        return;
      }
      this.successMessage.set(this.i18n.t().auth.forgotSuccess);
    } finally {
      this.submitting.set(false);
    }
  }

  private async handleResetSubmit(): Promise<void> {
    const password = this.password();
    const confirm = this.confirmPassword();

    if (password.length < 8 || password.length > 128) {
      this.errorMessage.set(this.i18n.t().auth.resetPasswordLengthError);
      return;
    }

    if (password !== confirm) {
      this.errorMessage.set(this.i18n.t().auth.resetMismatchError);
      return;
    }

    this.submitting.set(true);
    try {
      const result = await this.auth.updatePassword(password);
      if (result.error) {
        this.errorMessage.set(this.mapError(result.error));
        return;
      }
      this.passwordUpdated.set(true);
      this.successMessage.set(this.i18n.t().auth.resetSuccess);
    } finally {
      this.submitting.set(false);
    }
  }

  private resolveMode(): AuthMode {
    const mode = this.route.snapshot.data['mode'];
    if (mode === 'register' || mode === 'forgot' || mode === 'reset') {
      return mode;
    }
    return 'login';
  }

  private mapError(error: string): string {
    const a = this.i18n.t().auth;
    if (error === 'SUPABASE_NOT_CONFIGURED') {
      return a.configNoticeBody;
    }

    logDevError('auth', error);

    if (/invalid login credentials/i.test(error)) {
      return a.invalidCredentialsError;
    }
    if (/user already registered|already exists/i.test(error)) {
      return a.registerGenericError;
    }
    if (/rate limit|too many requests|for security purposes/i.test(error)) {
      return a.rateLimitError;
    }
    if (/email not confirmed/i.test(error)) {
      return a.emailNotConfirmedError;
    }
    if (/same password|different from the old/i.test(error)) {
      return a.samePasswordError;
    }
    return a.genericError;
  }
}
