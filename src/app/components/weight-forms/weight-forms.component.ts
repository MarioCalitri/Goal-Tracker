import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import {
  WeightTrackerService,
  TargetSettings,
  TargetUpdate,
  WeightEntryInput,
} from '../../services/weight-tracker.service';

import { WeightSetupComponent } from
  '../weight-setup/weight-setup.component';

import { WeightEntryFormComponent } from
  '../weight-entry-form/weight-entry-form.component';

@Component({
  selector: 'app-weight-forms',
  standalone: true,
  imports: [WeightSetupComponent, WeightEntryFormComponent],
  template: `
    @if (loading()) {
      <p role="status">Loading your target…</p>
    }

    @if (loadError()) {
      <p role="alert">{{ loadError() }}</p>
      <button
        type="button"
        (click)="loadTarget()"
        [disabled]="loading()"
      >
        Retry
      </button>
    }

    @if (successMessage()) {
      <p role="status">{{ successMessage() }}</p>
    }

    <div class="forms-layout">
      <app-weight-setup
        [targetWeight]="target()?.target_weight ?? null"
        [unit]="target()?.unit ?? 'lbs'"
        [saving]="loading() || savingTarget()"
        [errorMessage]="targetError()"
        (targetSubmitted)="saveTarget($event)"
      />

      <app-weight-entry-form
        [unit]="target()?.unit ?? 'lbs'"
        [saving]="loading() || savingEntry()"
        [errorMessage]="entryError()"
        (entrySubmitted)="saveEntry($event)"
      />
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .forms-layout {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
    }

    [role="alert"] {
      color: #a11919;
    }

    [role="status"] {
      line-height: 1.5;
    }

    @media (max-width: 720px) {
      .forms-layout {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class WeightFormsComponent {
  private readonly tracker = inject(WeightTrackerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly target = signal<TargetSettings | null>(null);
  readonly loading = signal(true);
  readonly savingTarget = signal(false);
  readonly savingEntry = signal(false);

  readonly loadError = signal('');
  readonly targetError = signal('');
  readonly entryError = signal('');
  readonly successMessage = signal('');

  constructor() {
    this.loadTarget();
  }

  // Load the saved target to populate the setup form.
  loadTarget(): void {
    this.loading.set(true);
    this.loadError.set('');

    this.tracker.getTarget().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: response => this.target.set(response),
      error: (failure: HttpErrorResponse) => {
        this.loadError.set(this.errorMessage(failure));
      },
    });
  }

  // Show success only after the API confirms the update.
  saveTarget(payload: TargetUpdate): void {
    if (this.loading() || this.savingTarget()) {
      return;
    }

    this.savingTarget.set(true);
    this.targetError.set('');
    this.successMessage.set('');

    this.tracker.updateTarget(payload).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.savingTarget.set(false))
    ).subscribe({
      next: response => {
        this.target.set(response);
        this.successMessage.set('Target weight saved successfully.');
      },
      error: (failure: HttpErrorResponse) => {
        this.targetError.set(this.errorMessage(failure));
      },
    });
  }

  // The shared service notifies dashboard/history after saving.
  saveEntry(payload: WeightEntryInput): void {
    if (this.loading() || this.savingEntry()) {
      return;
    }

    this.savingEntry.set(true);
    this.entryError.set('');
    this.successMessage.set('');

    this.tracker.addEntry(payload).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.savingEntry.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set('Weight entry saved successfully.');
      },
      error: (failure: HttpErrorResponse) => {
        this.entryError.set(this.errorMessage(failure));
      },
    });
  }

  // Display the error format agreed with the backend team.
  private errorMessage(failure: HttpErrorResponse): string {
    if (failure.status === 401) {
      return 'Your session has expired. Please log in again.';
    }

    return failure.error?.error
      ?? 'Could not connect to the server. Please try again.';
  }
}