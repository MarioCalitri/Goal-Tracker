import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, EMPTY, finalize, forkJoin, Subject, switchMap, tap } from 'rxjs';

import { AuthService } from '../services/auth.service';
import {
  TargetSettings,
  WeightEntry,
  WeightTrackerService,
  WeightUnit,
} from '../services/weight-tracker.service';
import {
  ProgressOverviewComponent,
  ProgressOverviewData,
} from '../components/progress-overview/progress-overview.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [FormsModule, RouterLink, ProgressOverviewComponent],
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
  readonly weighInOpen = signal(false);
  readonly submittingWeighIn = signal(false);
  readonly weighInError = signal('');
  readonly weighInSuccess = signal('');

  weighInWeight: number | null = null;
  weighInDate = this.today();
  weighInNote = '';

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

  toggleWeighIn(): void {
    if (this.submittingWeighIn()) return;
    const next = !this.weighInOpen();
    this.weighInOpen.set(next);
    this.weighInError.set('');
    this.weighInSuccess.set('');
    if (next) {
      this.weighInWeight = null;
      this.weighInDate = this.today();
      this.weighInNote = '';
    }
  }

  submitWeighIn(): void {
    if (this.submittingWeighIn()) return;

    const weightValue = Number(this.weighInWeight);
    if (!Number.isFinite(weightValue) || weightValue <= 0 || weightValue > 1000) {
      this.weighInError.set('Enter a valid weight between 0.1 and 1000.');
      return;
    }

    if (!this.weighInDate || this.weighInDate > this.today()) {
      this.weighInError.set('Enter a valid date that is not in the future.');
      return;
    }

    const trimmedNote = this.weighInNote.trim();
    if (trimmedNote.length > 255) {
      this.weighInError.set('Note must be 255 characters or fewer.');
      return;
    }

    const unit: WeightUnit = this.summary().unit ?? 'lbs';

    this.submittingWeighIn.set(true);
    this.weighInError.set('');
    this.weighInSuccess.set('');

    this.tracker.addEntry({
      weight: Number(weightValue.toFixed(1)),
      unit,
      logged_date: this.weighInDate,
      note: trimmedNote,
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.submittingWeighIn.set(false)),
    ).subscribe({
      next: () => {
        this.weighInWeight = null;
        this.weighInDate = this.today();
        this.weighInNote = '';
        this.weighInOpen.set(false);
        this.weighInSuccess.set('New weigh-in recorded.');
      },
      error: (failure: HttpErrorResponse) => {
        this.weighInError.set(this.getErrorMessage(failure));
      },
    });
  }

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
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