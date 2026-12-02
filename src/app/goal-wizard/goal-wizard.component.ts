import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { concatMap, finalize, of } from 'rxjs';
import {
  WeightTrackerService,
  WeightUnit,
} from '../services/weight-tracker.service';

@Component({
  selector: 'app-goal-wizard',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="goal-wizard">
      <h1>Goal Setup Wizard</h1>

      @if (loading()) {
        <p role="status">Loading your target…</p>
      } @else {
        <p>Step {{ step() }} of 2</p>

        @if (error()) {
          <p role="alert">{{ error() }}</p>
        }

        <form #goalForm="ngForm" (ngSubmit)="saveGoal()">
          @if (step() === 1) {
            <div class="wizard-step">
              <label for="targetWeight">Target Weight</label>
              <input
                id="targetWeight"
                name="targetWeight"
                type="number"
                step="0.1"
                min="1"
                max="1000"
                [(ngModel)]="targetWeight"
                required
              />

              <label for="unit">Weight Unit</label>
              <select id="unit" name="unit" [(ngModel)]="unit" required>
                <option value="lbs">Pounds (lbs)</option>
                <option value="kg">Kilograms (kg)</option>
              </select>

              <label for="currentWeight">
                Starting Weight ({{ unit }}, optional)
              </label>
              <input
                id="currentWeight"
                name="currentWeight"
                type="number"
                step="0.1"
                min="1"
                max="1000"
                [(ngModel)]="currentWeight"
              />

              <button
                type="button"
                (click)="nextStep()"
                [disabled]="goalForm.invalid"
              >
                Next
              </button>
            </div>
          } @else {
            <div class="wizard-step">
              <label for="notes">Starting Entry Note (optional)</label>
              <input
                id="notes"
                name="notes"
                type="text"
                [(ngModel)]="notes"
                maxlength="1000"
                [disabled]="saving()"
              />

              <div class="summary-preview">
                <p>
                  <strong>Target Weight:</strong>
                  {{ targetWeight }} {{ unit }}
                </p>

                @if (currentWeight !== null) {
                  <p>
                    <strong>Starting Weight:</strong>
                    {{ currentWeight }} {{ unit }}
                  </p>
                }
              </div>

              <button
                type="button"
                (click)="step.set(1)"
                [disabled]="saving()"
              >
                Back
              </button>

              <button type="submit" [disabled]="saving()">
                {{ saving() ? 'Saving…' : 'Save Goal' }}
              </button>
            </div>
          }
        </form>
      }
    </section>
  `,
})
export class GoalWizardComponent {
  private readonly tracker = inject(WeightTrackerService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly step = signal<1 | 2>(1);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');

  targetWeight: number | null = null;
  currentWeight: number | null = null;
  unit: WeightUnit = 'lbs';
  notes = '';

  constructor() {
    // Populate the form from the database instead of browser storage.
    this.tracker.getTarget().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: response => {
        this.targetWeight = response.target_weight;
        this.unit = response.unit;
      },
      error: failure => {
        this.error.set(
          failure.error?.error ?? 'Could not load your saved target.'
        );
      },
    });
  }

  private validWeight(value: number | null): value is number {
    return value !== null &&
      Number.isFinite(value) &&
      value >= 1 &&
      value <= 1000;
  }

  nextStep(): void {
    this.error.set('');

    if (
      !this.validWeight(this.targetWeight) ||
      (this.currentWeight !== null &&
        !this.validWeight(this.currentWeight))
    ) {
      this.error.set('Enter weights between 1 and 1000.');
      return;
    }

    this.step.set(2);
  }

  saveGoal(): void {
    if (this.step() !== 2 || this.saving()) {
      return;
    }

    if (
      !this.validWeight(this.targetWeight) ||
      (this.currentWeight !== null &&
        !this.validWeight(this.currentWeight)) ||
      !['kg', 'lbs'].includes(this.unit)
    ) {
      this.error.set('Check your weights and unit.');
      return;
    }

    this.saving.set(true);
    this.error.set('');

    // Capture this submission before starting the requests.
    const initialWeight = this.currentWeight;
    const unit = this.unit;
    const note = this.notes.trim();
    let targetSaved = false;

    this.tracker.updateTarget({
      target_weight: this.targetWeight,
      unit,
    }).pipe(
      concatMap(() => {
        targetSaved = true;

        if (initialWeight === null) {
          return of(null);
        }

        // The starting weight is a real history entry.
        return this.tracker.addEntry({
          weight: initialWeight,
          unit,
          logged_date: this.localToday(),
          note: note || 'Goal setup baseline',
        });
      }),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false))
    ).subscribe({
      next: () => {
        void this.router.navigate(['/dashboard']);
      },
      error: failure => {
        const message = failure.error?.error ?? 'Please try again.';

        this.error.set(
          targetSaved
            ? `Target saved, but the starting weight was not saved. ${message}`
            : `Could not save your target. ${message}`
        );
      },
    });
  }

  // Keep the date in the user's local timezone.
  private localToday(): string {
    const date = new Date();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${date.getFullYear()}-${month}-${day}`;
  }
}