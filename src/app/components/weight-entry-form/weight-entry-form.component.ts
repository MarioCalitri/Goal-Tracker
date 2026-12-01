import { Component, input, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

export interface WeightEntryPayload {
  weight: number;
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
          Weight
          @if (unit()) {
            ({{ unit() }})
          }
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
  // The parent supplies the agreed unit and API request state.
  readonly unit = input('');
  readonly saving = input(false);
  readonly errorMessage = input('');

  // Emit form data for the shared service integration.
  readonly entrySubmitted = output<WeightEntryPayload>();

  readonly validationError = signal('');

  weight: number | null = null;
  readonly today = this.localDate(new Date());
  loggedDate = this.today;
  note = '';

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

    // Validate the calendar date and reject future entries.
    const date = new Date(this.loggedDate + 'T00:00:00');

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(this.loggedDate) ||
      Number.isNaN(date.getTime()) ||
      this.localDate(date) !== this.loggedDate ||
      this.loggedDate > this.localDate(new Date())
    ) {
      this.validationError.set('Enter a valid date that is not in the future.');
      return;
    }

    this.entrySubmitted.emit({
      weight: this.weight,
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