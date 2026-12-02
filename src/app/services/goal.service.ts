import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { AuthService, User } from './auth.service';

export interface WeightEntry {
  id?: number;
  user_id: number;
  weight: number;
  entry_date: string; // YYYY-MM-DD
  notes?: string | null;
}

export interface GoalSummary {
  currentWeight: number | null;
  targetWeight: number | null;
  remainingWeight: number | null;
  progressPercent: number | null;
}

@Injectable({ providedIn: 'root' })
export class GoalService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private readonly apiUrl = 'http://localhost/goal-tracker/api';
  private readonly entriesStorageKey = 'goal_tracker_weight_entries';

  entries = signal<WeightEntry[]>(this.loadStoredEntries());

  targetWeight = computed<number | null>(() => {
    const user: User | null = this.auth.currentUser();
    return user ? user.target_weight : null;
  });

  latestEntry = computed<WeightEntry | null>(() => {
    const list = this.entries();
    if (!list.length) return null;
    return [...list].sort((a, b) => b.entry_date.localeCompare(a.entry_date))[0];
  });

  summary = computed<GoalSummary>(() => {
    const target = this.targetWeight();
    const current = this.latestEntry()?.weight ?? null;

    if (current === null || target === null) {
      return {
        currentWeight: current,
        targetWeight: target,
        remainingWeight: null,
        progressPercent: null,
      };
    }

    const remaining = Number((current - target).toFixed(1));
    const startWeight = this.entries()[0]?.weight ?? current;
    const totalDelta = Math.abs(startWeight - target);
    const completedDelta = Math.abs(startWeight - current);
    const progress =
      totalDelta > 0
        ? Math.min(100, Math.max(0, Math.round((completedDelta / totalDelta) * 100)))
        : current <= target
          ? 100
          : 0;

    return {
      currentWeight: current,
      targetWeight: target,
      remainingWeight: remaining,
      progressPercent: progress,
    };
  });

  loadEntries(): Observable<WeightEntry[]> {
    const user = this.auth.currentUser();
    if (!user) return of([]);

    return this.http
      .get<WeightEntry[]>(`${this.apiUrl}/get_weights.php`, {
        params: { user_id: user.id },
        withCredentials: true,
      })
      .pipe(
        tap((rows) => {
          if (Array.isArray(rows) && rows.length > 0) {
            this.entries.set(rows);
            localStorage.setItem(this.entriesStorageKey, JSON.stringify(rows));
          }
        }),
        catchError(() => of(this.entries()))
      );
  }

  addWeightEntry(entry: Omit<WeightEntry, 'user_id'>): Observable<WeightEntry> {
    const user = this.auth.currentUser();
    const payload: WeightEntry = {
      ...entry,
      user_id: user?.id ?? 1,
      weight: Number(entry.weight),
      notes: entry.notes?.trim() ? entry.notes.trim() : null,
    };

    return this.http
      .post<WeightEntry | { entry: WeightEntry }>(`${this.apiUrl}/add_weight.php`, payload, {
        withCredentials: true,
      })
      .pipe(
        map((res): WeightEntry => ('entry' in res ? res.entry : res)),
        tap((saved) => {
          const updated = [saved, ...this.entries()];
          this.entries.set(updated);
          localStorage.setItem(this.entriesStorageKey, JSON.stringify(updated));
        }),
        catchError(() => {
          const localSaved: WeightEntry = { ...payload, id: Date.now() };
          const updated = [localSaved, ...this.entries()];
          this.entries.set(updated);
          localStorage.setItem(this.entriesStorageKey, JSON.stringify(updated));
          return of(localSaved);
        })
      );
  }

  updateGoal(targetWeight: number, initialWeight?: number | null, notes?: string): void {
    const cleanTarget = Number(targetWeight);
    this.auth.updateStoredTargetWeight(cleanTarget);

    if (initialWeight !== undefined && initialWeight !== null && !Number.isNaN(initialWeight)) {
      const today = new Date().toISOString().slice(0, 10);
      const localSaved: WeightEntry = {
        id: Date.now(),
        user_id: this.auth.currentUser()?.id ?? 1,
        weight: Number(initialWeight),
        entry_date: today,
        notes: notes?.trim() ? notes.trim() : 'Goal setup baseline',
      };
      const updated = [localSaved, ...this.entries()];
      this.entries.set(updated);
      localStorage.setItem(this.entriesStorageKey, JSON.stringify(updated));
    }
  }

  private loadStoredEntries(): WeightEntry[] {
    const raw = localStorage.getItem(this.entriesStorageKey);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as WeightEntry[];
    } catch {
      return [];
    }
  }
}