import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  forkJoin,
  of,
  startWith,
  switchMap,
} from 'rxjs';

import { AuthService } from '../services/auth.service';
import {
  WeightTrackerService,
  TargetSettings,
  WeightEntry,
  WeightUnit,
} from '../services/weight-tracker.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="dashboard">
      <header class="dashboard-header">
        <div>
          <h1>Goal Dashboard</h1>

          @if (auth.currentUser(); as user) {
            <p>Welcome back, {{ user.name }}.</p>
          }
        </div>

        <a routerLink="/setup" class="btn">Goal Wizard</a>
      </header>

      @if (loading()) {
        <p role="status">Loading your dashboard…</p>
      } @else if (errorMessage()) {
        <p role="alert">{{ errorMessage() }}</p>
        <button type="button" (click)="reload()">Try Again</button>
      } @else {
        <div class="stats-grid">
          <div class="stat-card">
            <span class="label">Target Weight</span>
            <strong class="value">
              @if (target()?.target_weight !== null) {
                {{ target()?.target_weight | number:'1.1-1' }}
                {{ displayUnit() }}
              } @else {
                Not set
              }
            </strong>
          </div>

          <div class="stat-card">
            <span class="label">Current Weight</span>
            <strong class="value">
              @if (currentWeight() !== null) {
                {{ currentWeight() | number:'1.1-1' }}
                {{ displayUnit() }}
              } @else {
                No entry yet
              }
            </strong>
          </div>

          <div class="stat-card">
            <span class="label">Remaining to Goal</span>
            <strong class="value">
              @if (remainingWeight() !== null) {
                {{ remainingWeight() | number:'1.1-1' }}
                {{ displayUnit() }}
              } @else {
                --
              }
            </strong>
          </div>

          <div class="stat-card">
            <span class="label">Progress</span>
            <strong class="value">
              @if (progressPercent() !== null) {
                {{ progressPercent() }}%
              } @else {
                --
              }
            </strong>
          </div>
        </div>

        @if (entries().length > 0) {
          <section class="recent-entries">
            <h2>Recent Weigh-Ins</h2>

            <ul>
              @for (item of entries().slice(0, 5); track item.id) {
                <li>
                  <span>{{ item.logged_date }}</span>
                  <strong>
                    {{ item.weight | number:'1.1-1' }} {{ item.unit }}
                  </strong>

                  @if (item.note) {
                    <span> — {{ item.note }}</span>
                  }
                </li>
              }
            </ul>
          </section>
        } @else {
          <p>No weight entries yet.</p>
        }
      }
    </section>
  `,
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  readonly auth = inject(AuthService);

  private readonly tracker = inject(WeightTrackerService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly target = signal<TargetSettings | null>(null);
  readonly entries = signal<WeightEntry[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal('');

  readonly displayUnit = computed<WeightUnit>(
    () => this.target()?.unit ?? 'lbs',
  );

  readonly currentWeight = computed<number | null>(() => {
    const latest = this.entries()[0];

    return latest
      ? this.convertWeight(latest.weight, latest.unit, this.displayUnit())
      : null;
  });

  readonly remainingWeight = computed<number | null>(() => {
    const current = this.currentWeight();
    const targetWeight = this.target()?.target_weight;

    if (current === null || targetWeight == null) {
      return null;
    }

    return Math.max(0, current - targetWeight);
  });

  readonly progressPercent = computed<number | null>(() => {
    const list = this.entries();
    const current = this.currentWeight();
    const targetWeight = this.target()?.target_weight;

    if (!list.length || current === null || targetWeight == null) {
      return null;
    }

    if (current <= targetWeight) {
      return 100;
    }

    const earliest = list[list.length - 1];
    const startingWeight = this.convertWeight(
      earliest.weight,
      earliest.unit,
      this.displayUnit(),
    );

    const totalToLose = startingWeight - targetWeight;

    if (totalToLose <= 0) {
      return 0;
    }

    const lost = startingWeight - current;

    return Math.min(
      100,
      Math.max(0, Math.round((lost / totalToLose) * 100)),
    );
  });

  constructor() {
    this.tracker.changes$
      .pipe(
        startWith(undefined),
        switchMap(() => this.loadDashboard()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  reload(): void {
    this.loadDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }

  private loadDashboard() {
    this.loading.set(true);
    this.errorMessage.set('');

    return forkJoin({
      target: this.tracker.getTarget(),
      entries: this.tracker.getEntries(),
    }).pipe(
      switchMap(response => {
        this.target.set(response.target);

        // Most recent date first; ID resolves entries on the same day.
        this.entries.set(
          [...response.entries.entries].sort(
            (a, b) =>
              b.logged_date.localeCompare(a.logged_date) ||
              b.id - a.id,
          ),
        );

        this.loading.set(false);
        return of(response);
      }),
      catchError(failure => {
        this.loading.set(false);

        if (failure.status === 401) {
          void this.router.navigate(['/login']);
        } else {
          this.errorMessage.set(
            'Could not load your dashboard. Please try again.',
          );
        }

        return of(null);
      }),
    );
  }

  private convertWeight(
    weight: number,
    from: WeightUnit,
    to: WeightUnit,
  ): number {
    const value = Number(weight);

    if (from === to) {
      return value;
    }

    return from === 'kg'
      ? value * 2.2046226218
      : value / 2.2046226218;
  }
}