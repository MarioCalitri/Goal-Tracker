import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { WeightEntry, WeightTrackerService } from '../../services/weight-tracker.service';

interface HistoryRow extends WeightEntry {
  /** Current row weight minus the next older entry's weight. */
  changeFromPrevious: number | null;
}

@Component({
  selector: 'app-weight-history',
  standalone: true,
  imports: [DecimalPipe],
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
                    <button type="button" class="delete-button" (click)="deleteEntry(entry)" [disabled]="deletingId() !== null" [attr.aria-label]="'Delete entry from ' + entry.logged_date">
                      {{ deletingId() === entry.id ? 'Deleting…' : 'Delete' }}
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="entry-count">{{ rows().length }} {{ rows().length === 1 ? 'entry' : 'entries' }} recorded</p>
      }
    </section>
  `,
  styles: `
    :host { display:block; width:100%; color:#203047; }
    .history-page { max-width:1100px; margin:0 auto; padding:28px 18px; }
    .history-header { display:flex; align-items:flex-end; justify-content:space-between; gap:16px; margin-bottom:24px; }
    .eyebrow { margin:0 0 7px; color:#64748b; font-size:.75rem; font-weight:700; letter-spacing:.12em; }
    h1 { margin:0; font-size:clamp(1.7rem,4vw,2.3rem); }
    .intro { margin:8px 0 0; color:#64748b; }
    button { cursor:pointer; font:inherit; }
    button:disabled { cursor:not-allowed; opacity:.6; }
    .refresh-button { border:1px solid #cbd5e1; border-radius:8px; padding:9px 15px; background:#fff; color:#24364b; }
    .table-wrap { overflow-x:auto; border:1px solid #e2e8f0; border-radius:12px; background:#fff; }
    table { width:100%; border-collapse:collapse; min-width:700px; }
    th,td { padding:14px 16px; text-align:left; border-bottom:1px solid #edf1f5; }
    th { background:#f8fafc; color:#526174; font-size:.82rem; font-weight:700; }
    tbody tr:last-child td { border-bottom:0; }
    .weight-cell { font-weight:700; white-space:nowrap; }
    .note-cell { max-width:240px; overflow-wrap:anywhere; color:#526174; }
    .loss { color:#15803d; font-weight:700; }
    .gain { color:#b45309; font-weight:700; }
    .muted { color:#94a3b8; }
    .delete-button { border:1px solid #fecaca; border-radius:7px; padding:7px 10px; background:#fff; color:#b91c1c; }
    .message { margin:14px 0; padding:12px 14px; border-radius:8px; }
    .error { background:#fef2f2; color:#991b1b; }
    .error button { margin-left:10px; border:0; background:transparent; text-decoration:underline; color:inherit; }
    .success { background:#f0fdf4; color:#166534; }
    .empty-state { padding:42px 20px; text-align:center; color:#64748b; background:#f8fafc; border:1px dashed #cbd5e1; border-radius:12px; }
    .empty-state h2 { margin:0 0 8px; color:#203047; }
    .empty-state p { margin:0; }
    .entry-count { color:#64748b; font-size:.85rem; text-align:right; }
    .visually-hidden { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
    @media (max-width:600px) { .history-header { align-items:flex-start; flex-direction:column; } }
  `,
})
export class WeightHistoryComponent {
  private readonly tracker = inject(WeightTrackerService);
  private readonly destroyRef = inject(DestroyRef);

  readonly rows = signal<HistoryRow[]>([]);
  readonly loading = signal(false);
  readonly deletingId = signal<number | null>(null);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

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
        this.rows.set(entries.map((entry, index) => ({
          ...entry,
          changeFromPrevious: index < entries.length - 1
            ? Number((entry.weight - entries[index + 1].weight).toFixed(2))
            : null,
        })));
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
        // changes$ also triggers a refresh; this immediate update keeps the UI responsive.
        this.rows.update(current => current.filter(row => row.id !== entry.id));
        this.recalculateChanges();
      },
      error: (failure: HttpErrorResponse) => this.errorMessage.set(this.getError(failure)),
    });
  }

  private recalculateChanges(): void {
    const current = this.rows();
    this.rows.set(current.map((entry, index) => ({
      ...entry,
      changeFromPrevious: index < current.length - 1
        ? Number((entry.weight - current[index + 1].weight).toFixed(2))
        : null,
    })));
  }

  private getError(failure: HttpErrorResponse): string {
    if (failure.status === 401) return 'Your session has expired. Please log in again.';
    return failure.error?.error ?? 'Could not load or update weight history. Please try again.';
  }
}
