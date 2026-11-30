import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h2>Log In</h2>
      <p>Sign in to track your weight-loss goals.</p>

      @if (errorMsg()) {
        <div class="error">{{ errorMsg() }}</div>
      }

      <form (ngSubmit)="onSubmit()" #loginForm="ngForm">
        <label>
          Email
          <input type="email" name="email" [(ngModel)]="email" required email />
        </label>

        <label>
          Password
          <input type="password" name="password" [(ngModel)]="password" required />
        </label>

        <button type="submit" [disabled]="loginForm.invalid || loading()">
          {{ loading() ? 'Logging in...' : 'Log In' }}
        </button>
      </form>

      <p class="switch-link">
        Need an account? <a routerLink="/register">Register here</a>
      </p>
    </section>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  errorMsg = signal('');

  onSubmit(): void {
    this.errorMsg.set('');
    this.loading.set(true);

    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err?.error?.error || 'Login failed. Check your credentials.');
      },
    });
  }
}