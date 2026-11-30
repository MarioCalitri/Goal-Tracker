import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h2>Create Account</h2>
      <p>Start tracking your weight loss progress.</p>

      @if (errorMsg()) {
        <div class="error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="onSubmit()" #regForm="ngForm">
        <label>
          Name
          <input type="text" name="name" [(ngModel)]="name" required maxlength="100" />
        </label>

        <label>
          Email
          <input type="email" name="email" [(ngModel)]="email" required email />
        </label>

        <label>
          Password (min 6 characters)
          <input type="password" name="password" [(ngModel)]="password" required minlength="6" />
        </label>

        <label>
          Target Weight (optional)
          <input type="number" name="targetWeight" [(ngModel)]="targetWeight" step="0.1" min="1" />
        </label>

        <button type="submit" [disabled]="regForm.invalid || loading()">
          {{ loading() ? 'Creating account...' : 'Register' }}
        </button>
      </form>

      <p class="switch-link">
        Already have an account? <a routerLink="/login">Log in</a>
      </p>
    </section>
  `,
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  name = '';
  email = '';
  password = '';
  targetWeight: number | null = null;
  loading = signal(false);
  errorMsg = signal('');

  onSubmit(): void {
    this.errorMsg.set('');
    this.loading.set(true);

    this.auth
      .register({
        name: this.name,
        email: this.email,
        password: this.password,
        target_weight: this.targetWeight,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.loading.set(false);
          this.errorMsg.set(err?.error?.error || 'Registration failed.');
        },
      });
  }
}