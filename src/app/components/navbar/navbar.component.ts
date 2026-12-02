import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  styleUrl: './navbar.component.css',
  template: `
    <header class="app-header">
      <h1>GOAL Weight Tracker APP</h1>
    </header>

    <nav class="navbar">
      @if (auth.currentUser(); as user) {
        <div class="nav-links">
          <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/history" routerLinkActive="active">History</a>
        </div>

        <div class="nav-user">
          <span>Hi, {{ user.name }}</span>
          <button type="button" (click)="auth.logout()">Logout</button>
        </div>
      } @else {
        <div class="nav-links">
          <a routerLink="/login" routerLinkActive="active">Login</a>
          <a routerLink="/register" routerLinkActive="active">Register</a>
        </div>
      }
    </nav>
  `,
})
export class NavbarComponent {
  auth = inject(AuthService);
}