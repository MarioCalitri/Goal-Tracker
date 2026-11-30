import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

export interface User {
  id: number;
  name: string;
  email: string;
  target_weight: number | null;
}

export interface AuthResponse {
  message: string;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly apiUrl = 'http://localhost/goal-tracker/api';
  private readonly storageKey = 'goal_tracker_user';

  currentUser = signal<User | null>(this.loadStoredUser());

  isLoggedIn(): boolean {
    return this.currentUser() !== null;
  }

  register(payload: {
    name: string;
    email: string;
    password: string;
    target_weight?: number | null;
  }): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register.php`, payload, {
        withCredentials: true,
      })
      .pipe(tap((res) => this.setUser(res.user)));
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login.php`, credentials, {
        withCredentials: true,
      })
      .pipe(tap((res) => this.setUser(res.user)));
  }

  logout(): void {
    this.http
      .post(`${this.apiUrl}/logout.php`, {}, { withCredentials: true })
      .subscribe({
        next: () => this.clearSession(),
        error: () => this.clearSession(),
      });
  }

  updateStoredTargetWeight(targetWeight: number | null): void {
    const user = this.currentUser();
    if (!user) return;
    this.setUser({ ...user, target_weight: targetWeight });
  }

  private clearSession(): void {
    localStorage.removeItem(this.storageKey);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  private setUser(user: User): void {
    localStorage.setItem(this.storageKey, JSON.stringify(user));
    this.currentUser.set(user);
  }

  private loadStoredUser(): User | null {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }
}