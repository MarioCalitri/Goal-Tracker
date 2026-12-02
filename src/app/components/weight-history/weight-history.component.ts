import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  WeightEntry,
  WeightTrackerService,
  WeightUnit,
} from '../../services/weight-tracker.service';

interface HistoryRow extends WeightEntry {
  /** Current row weight minus the next older entry's weight. */
  changeFromPrevious: number | null;
}

@Component({
  selector: 'app-weight-history',
  standalone: true,
  imports: [DecimalPipe, FormsModule],
  styleUrl: './weight-history.component.css',
  template: `
    <section class="history-page" aria-labelledby="history-title">
      <header class="history-header">
        <div>
          <p class="eyebrow">YOUR JOURNEY</p>
          <h1 id="history-title">Weight History</h1>
          <p class="intro">Review your recorded weights and track how they change over time.</p>
        </div>
        <button type="button" class="refresh-button" (click)="loadHistory()" [disabled]="loading()">
          {{ loading() ? 'Refreshing…' : 'Refresh' }}
        </button>
      </header>

      @if (errorMessage()) {
        <div class="message error" role="alert">
          {{ errorMessage() }}
          <button type="button" (click)="loadHistory()">Try again</button>
        </div>
      }
      @if (successMessage()) {
        <p class="message success" role="status">{{ successMessage() }}</p>
      }
      @if (loading() && rows().length === 0) {
        <p class="empty-state" role="status">Loading your weight history…</p>
      } @else if (!loading() && rows().length === 0 && !errorMessage()) {
        <div class="empty-state">
          <h2>No weight entries yet</h2>
          <p>Your saved weight measurements will appear here.</p>
        </div>
      } @else if (rows().length > 0) {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Weight</th>
                <th scope="col">Change from previous</th>
                <th scope="col">Note</th>
                <th scope="col"><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (entry of rows(); track entry.id) {
                <tr>
                  @if (editingId() === entry.id) {
                    <td>
                      <input
                        type="date"
                        class="inline-input inline-date"
                        [(ngModel)]="editDate"
                        [max]="today()"
                        [disabled]="updatingId() !== null"
                        aria-label="Edit date"
                      />
                    </td>
                    <td class="weight-cell">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="1000"
                        class="inline-input inline-weight"
                        [(ngModel)]="editWeight"
                        [disabled]="updatingId() !== null"
                        aria-label="Edit weight"
                      />
                      {{ entry.unit }}
                    </td>
                    <td>
                      @if (entry.changeFromPrevious === null) {
                        <span class="muted">—</span>
                      } @else {
                        <span [class.loss]="entry.changeFromPrevious < 0" [class.gain]="entry.changeFromPrevious > 0">
                          {{ entry.changeFromPrevious > 0 ? '+' : '' }}{{ entry.changeFromPrevious | number:'1.0-2' }} {{ entry.unit }}
                        </span>
                      }
                    </td>
                    <td class="note-cell">
                      <input
                        type="text"
                        maxlength="255"
                        class="inline-input"
                        [(ngModel)]="editNote"
                        [disabled]="updatingId() !== null"
                        aria-label="Edit note"
                      />
                    </td>
                    <td class="action-cell">
                      <button
                        type="button"
                        class="save-button"
                        (click)="saveEdit(entry)"
                        [disabled]="updatingId() !== null"
                      >
                        {{ updatingId() === entry.id ? 'Saving…' : 'Save' }}
                      </button>
                      <button
                        type="button"
                        class="cancel-button"
                        (click)="cancelEdit()"
                        [disabled]="updatingId() !== null"
                      >
                        Cancel
                      </button>
                    </td>
                  } @else {
                    <td>{{ entry.logged_date }}</td>
                    <td class="weight-cell">{{ entry.weight | number:'1.0-2' }} {{ entry.unit }}</td>
                    <td>
                      @if (entry.changeFromPrevious === null) {
                        <span class="muted">—</span>
                      } @else {
                        <span [class.loss]="entry.changeFromPrevious < 0" [class.gain]="entry.changeFromPrevious > 0">
                          {{ entry.changeFromPrevious > 0 ? '+' : '' }}{{ entry.changeFromPrevious | number:'1.0-2' }} {{ entry.unit }}
                        </span>
                      }
                    </td>
                    <td class="note-cell">{{ entry.note || '—' }}</td>
                    <td class="action-cell">
                      <button
                        type="button"
                        class="edit-button"
                        (click)="startEdit(entry)"
                        [disabled]="deletingId() !== null || updatingId() !== null"
                        [attr.aria-label]="'Update entry from ' + entry.logged_date"
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        class="delete-button"
                        (click)="deleteEntry(entry)"
                        [disabled]="deletingId() !== null || updatingId() !== null"
                        [attr.aria-label]="'Delete entry from ' + entry.logged_date"
                      >
                        {{ deletingId() === entry.id ? 'Deleting…' : 'Delete' }}
                      </button>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="entry-count">{{ rows().length }} {{ rows().length === 1 ? 'entry' : 'entries' }} recorded</p>
      }
    </section>
  `,
})
export class WeightHistoryComponent {
  private readonly tracker = inject(WeightTrackerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly rows = signal<HistoryRow[]>([]);
  readonly loading = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly updatingId = signal<number | null>(null);
  readonly editingId = signal<number | null>(null);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  editDate = '';
  editWeight: number | null = null;
  editNote = '';
  private editUnit: WeightUnit = 'lbs';

  constructor() {
    this.loadHistory();
    // Refresh after another component successfully adds or updates data.
    this.tracker.changes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.loadHistory());
  }

  loadHistory(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.tracker.getEntries().pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.loading.set(false)),
    ).subscribe({
      next: response => {
        const entries = [...(response.entries ?? [])].sort((a, b) =>
          b.logged_date.localeCompare(a.logged_date) || b.id - a.id
        );
        this.rows.set(this.withChanges(entries));
      },
      error: (failure: HttpErrorResponse) => this.errorMessage.set(this.getError(failure)),
    });
  }

  startEdit(entry: WeightEntry): void {
    this.errorMessage.set('');
    this.successMessage.set('');
    this.editingId.set(entry.id);
    this.editDate = entry.logged_date;
    this.editWeight = entry.weight;
    this.editNote = entry.note ?? '';
    this.editUnit = entry.unit;
  }

  cancelEdit(): void {
    if (this.updatingId() !== null) return;
    this.editingId.set(null);
  }

  saveEdit(entry: WeightEntry): void {
    if (this.updatingId() !== null) return;

    const weightValue = Number(this.editWeight);
    if (!Number.isFinite(weightValue) || weightValue <= 0 || weightValue > 1000) {
      this.errorMessage.set('Enter a valid weight between 0.1 and 1000.');
      return;
    }

    if (!this.editDate || this.editDate > this.today()) {
      this.errorMessage.set('Enter a valid date that is not in the future.');
      return;
    }

    const trimmedNote = this.editNote.trim();
    if (trimmedNote.length > 255) {
      this.errorMessage.set('Note must be 255 characters or fewer.');
      return;
    }

    this.updatingId.set(entry.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.tracker.updateEntry(entry.id, {
      weight: Number(weightValue.toFixed(1)),
      unit: this.editUnit,
      logged_date: this.editDate,
      note: trimmedNote,
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.updatingId.set(null)),
    ).subscribe({
      next: response => {
        const updated = response.entry ?? {
          ...entry,
          weight: Number(weightValue.toFixed(1)),
          unit: this.editUnit,
          logged_date: this.editDate,
          note: trimmedNote || null,
        };
        this.editingId.set(null);
        this.successMessage.set('Weight entry updated successfully.');

        const resorted = this.rows()
          .map(row => (row.id === entry.id ? { ...row, ...updated } : row))
          .sort((a, b) => b.logged_date.localeCompare(a.logged_date) || b.id - a.id);
        this.rows.set(this.withChanges(resorted));
      },
      error: (failure: HttpErrorResponse) => this.errorMessage.set(this.getError(failure)),
    });
  }

  deleteEntry(entry: WeightEntry): void {
    if (this.deletingId() !== null) return;
    const confirmed = window.confirm(`Delete the weight entry from ${entry.logged_date}?`);
    if (!confirmed) return;

    this.deletingId.set(entry.id);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.tracker.deleteEntry(entry.id).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.deletingId.set(null)),
    ).subscribe({
      next: () => {
        this.successMessage.set('Weight entry deleted successfully.');
        this.rows.update(current => this.withChanges(current.filter(row => row.id !== entry.id)));
      },
      error: (failure: HttpErrorResponse) => this.errorMessage.set(this.getError(failure)),
    });
  }

  private withChanges(entries: WeightEntry[]): HistoryRow[] {
    return entries.map((entry, index) => ({
      ...entry,
      changeFromPrevious: index < entries.length - 1
        ? Number((entry.weight - entries[index + 1].weight).toFixed(2))
        : null,
    }));
  }

  private today(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
  }

  private getError(failure: HttpErrorResponse): string {
    if (failure.status === 401) return 'Your session has expired. Please log in again.';
    return failure.error?.error ?? 'Could not load or update weight history. Please try again.';
  }
}