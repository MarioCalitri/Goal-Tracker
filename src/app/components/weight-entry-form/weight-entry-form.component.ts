import { Component, effect, input, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import type { WeightUnit } from '../../services/weight-tracker.service';

export interface WeightEntryPayload {
  weight: number;
  unit: WeightUnit;
  logged_date: string;
  note: string;
}

@Component({
  selector: 'app-weight-entry-form',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="weight-entry" aria-labelledby="entry-heading">
      <h2 id="entry-heading">Log Your Weight</h2>
      <p>Record your weight to track your progress.</p>

      @if (errorMessage()) {
        <p role="alert">{{ errorMessage() }}</p>
      }

      @if (validationError()) {
        <p role="alert">{{ validationError() }}</p>
      }

      <form #entryForm="ngForm" (ngSubmit)="onSubmit(entryForm)">
        <label for="entry-weight">
          Weight ({{ selectedUnit }})
        </label>

        <input
          type="number"
          id="entry-weight"
          name="weight"
          [(ngModel)]="weight"
          #weightField="ngModel"
          required
          min="1"
          step="0.1"
          placeholder="Enter your weight"
          [disabled]="saving()"
        />

        @if (weightField.invalid && weightField.touched) {
          <p role="alert">Enter a weight of at least 1.</p>
        }

        <label for="entry-unit">Weight unit</label>

        <select
          id="entry-unit"
          name="entryUnit"
          [(ngModel)]="selectedUnit"
          [disabled]="saving()"
          required
        >
          <option value="lbs">Pounds (lbs)</option>
          <option value="kg">Kilograms (kg)</option>
        </select>

        <label for="entry-date">Date</label>

        <input
          type="date"
          id="entry-date"
          name="loggedDate"
          [(ngModel)]="loggedDate"
          required
          [max]="today"
          [disabled]="saving()"
        />

        <label for="entry-note">Note (optional)</label>

        <textarea
          id="entry-note"
          name="note"
          [(ngModel)]="note"
          rows="3"
          placeholder="Add a note about this entry"
          [disabled]="saving()"
        ></textarea>

        <button
          type="submit"
          [disabled]="entryForm.invalid || saving()"
        >
          {{ saving() ? 'Saving…' : 'Save Weight Entry' }}
        </button>
      </form>
    </section>
  `,
  styleUrl: './weight-entry-form.component.css',
})
export class WeightEntryFormComponent {
  // The parent supplies the initial unit and API request state.
  readonly unit = input<WeightUnit>('lbs');
  readonly saving = input(false);
  readonly errorMessage = input('');

  // Emit the payload expected by the shared service.
  readonly entrySubmitted = output<WeightEntryPayload>();

  readonly validationError = signal('');

  selectedUnit: WeightUnit = 'lbs';
  weight: number | null = null;
  readonly today = this.localDate(new Date());
  loggedDate = this.today;
  note = '';

  constructor() {
    // Synchronize the initial unit supplied by the parent.
    effect(() => {
      this.selectedUnit = this.unit();
    });
  }

  onSubmit(form: NgForm): void {
    if (this.saving()) {
      return;
    }

    this.validationError.set('');

    if (
      form.invalid ||
      this.weight === null ||
      !Number.isFinite(this.weight) ||
      this.weight < 1
    ) {
      form.control.markAllAsTouched();
      this.validationError.set('Enter a valid weight and date.');
      return;
    }

    // Validate the selected unit before emitting the entry.
    if (this.selectedUnit !== 'kg' && this.selectedUnit !== 'lbs') {
      this.validationError.set('Select kg or lbs.');
      return;
    }

    // Validate the calendar date and reject future entries.
    const date = new Date(this.loggedDate + 'T00:00:00');

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(this.loggedDate) ||
      Number.isNaN(date.getTime()) ||
      this.localDate(date) !== this.loggedDate ||
      this.loggedDate > this.localDate(new Date())
    ) {
      this.validationError.set(
        'Enter a valid date that is not in the future.'
      );
      return;
    }

    this.entrySubmitted.emit({
      weight: this.weight,
      unit: this.selectedUnit,
      logged_date: this.loggedDate,
      note: this.note.trim(),
    });
  }

  // Format a local calendar date without UTC date shifts.
  private localDate(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}