import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  imports: [RouterLink, FormsModule],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  name = signal('');
  email = signal('');
  password = signal('');
  commitmentDays = signal(5);
  agreeTerms = signal(true);
  errorMessage = signal<string | null>(null);
  isLoading = signal(false);

  onSubmit(): void {
    if (!this.name() || !this.email() || !this.password()) {
      this.errorMessage.set('Por favor completa todos los campos para crear tu cuenta.');
      return;
    }

    if (!this.agreeTerms()) {
      this.errorMessage.set('Debes aceptar el pacto de disciplina ética.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    setTimeout(() => {
      const success = this.auth.register(this.name(), this.email(), this.password(), this.commitmentDays());
      this.isLoading.set(false);
      if (success) {
        this.router.navigate(['/']);
      } else {
        this.errorMessage.set('No se pudo registrar la cuenta. Inténtalo de nuevo.');
      }
    }, 700);
  }
}
