import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [RouterLink, FormsModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = signal('alex.focus@cofu.io');
  password = signal('password123');
  rememberMe = signal(true);
  errorMessage = signal<string | null>(null);
  isLoading = signal(false);

  onSubmit(): void {
    if (!this.email() || !this.password()) {
      this.errorMessage.set('Por favor completa todos los campos.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    setTimeout(() => {
      const success = this.auth.login(this.email(), this.password());
      this.isLoading.set(false);
      if (success) {
        this.router.navigate(['/']);
      } else {
        this.errorMessage.set('Credenciales inválidas. Inténtalo de nuevo.');
      }
    }, 600);
  }

  loginWithGoogle(): void {
    this.isLoading.set(true);
    setTimeout(() => {
      this.auth.login('alex.google@cofu.io');
      this.isLoading.set(false);
      this.router.navigate(['/']);
    }, 600);
  }
}
