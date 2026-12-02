import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, forkJoin, Subject, switchMap, tap } from 'rxjs';

import { AuthService } from '../services/auth.service';
import {
  TargetSettings,
  WeightEntry,
  WeightTrackerService,
} from '../services/weight-tracker.service';
import {
  ProgressOverviewComponent,
  ProgressOverviewData,
} from '../components/progress-overview/progress-overview.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, ProgressOverviewComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  private readonly tracker = inject(WeightTrackerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refreshRequests = new Subject<void>();

  readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly summary = signal<ProgressOverviewData>({
    startingWeight: null,
    currentWeight: null,
    targetWeight: null,
    remainingWeight: null,
    progressPercent: null,
    unit: 'lbs',
  });
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  constructor() {
    this.refreshRequests.pipe(
      switchMap(() => {
        this.loading.set(true);
        this.errorMessage.set('');

        return forkJoin({
          target: this.tracker.getTarget(),
          result: this.tracker.getEntries(),
        }).pipe(
          tap(({ target, result }) => this.summary.set(this.createSummary(target, result.entries ?? []))),
          catchError((failure: HttpErrorResponse) => {
            if (failure.status === 401) {
              void this.router.navigate(['/login']);
            }
            this.errorMessage.set(this.getErrorMessage(failure));
            return EMPTY;
          }),
          finalize(() => this.loading.set(false)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe();

    this.tracker.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadDashboard());

    this.loadDashboard();
  }

  loadDashboard(): void {
    this.refreshRequests.next();
  }

  private createSummary(target: TargetSettings, entries: WeightEntry[]): ProgressOverviewData {
    const ordered = [...entries].sort((a, b) =>
      a.logged_date.localeCompare(b.logged_date) || a.id - b.id,
    );
    const firstEntry = ordered[0] ?? null;
    const latestEntry = ordered.at(-1) ?? null;
    const unit = latestEntry?.unit ?? target.unit;

    const startingWeight = firstEntry
      ? this.convertWeight(firstEntry.weight, firstEntry.unit, unit)
      : null;
    const currentWeight = latestEntry
      ? this.convertWeight(latestEntry.weight, latestEntry.unit, unit)
      : null;
    const targetWeight = target.target_weight === null
      ? null
      : this.convertWeight(target.target_weight, target.unit, unit);

    const remainingWeight = currentWeight === null || targetWeight === null
      ? null
      : Number((currentWeight - targetWeight).toFixed(1));

    return {
      startingWeight,
      currentWeight,
      targetWeight,
      remainingWeight,
      progressPercent: this.calculateProgress(startingWeight, currentWeight, targetWeight),
      unit,
    };
  }

  private calculateProgress(
    startingWeight: number | null,
    currentWeight: number | null,
    targetWeight: number | null,
  ): number | null {
    if (startingWeight === null || currentWeight === null || targetWeight === null) {
      return null;
    }

    if (startingWeight === targetWeight) {
      return currentWeight === targetWeight ? 100 : 0;
    }

    const progress = ((currentWeight - startingWeight) / (targetWeight - startingWeight)) * 100;
    return Math.min(100, Math.max(0, Math.round(progress)));
  }

  private convertWeight(weight: number, from: WeightEntry['unit'], to: WeightEntry['unit']): number {
    if (from === to) return weight;
    const pounds = from === 'kg' ? weight * 2.2046226218 : weight;
    return to === 'kg' ? pounds / 2.2046226218 : pounds;
  }

  private getErrorMessage(failure: HttpErrorResponse): string {
    if (failure.status === 401) {
      return 'Your session has expired. Please log in again.';
    }
    return failure.error?.error ?? 'Could not load your progress. Please try again.';
  }
}
