import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GoalService } from '../services/goal.service';

@Component({
  selector: 'app-goal-wizard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="goal-wizard">
      <h1>Goal Setup Wizard</h1>
      <p>Step {{ step() }} of 2</p>

      <div *ngIf="step() === 1" class="wizard-step">
        <label for="targetWeight">Target Weight (lbs)</label>
        <input
          id="targetWeight"
          name="targetWeight"
          type="number"
          step="0.1"
          [(ngModel)]="targetWeight"
          required
        />

        <label for="currentWeight">Current Starting Weight (lbs, optional)</label>
        <input
          id="currentWeight"
          name="currentWeight"
          type="number"
          step="0.1"
          [(ngModel)]="currentWeight"
        />

        <button type="button" (click)="nextStep()" [disabled]="!targetWeight || targetWeight <= 0">
          Next
        </button>
      </div>

      <div *ngIf="step() === 2" class="wizard-step">
        <label for="notes">Goal Notes (optional)</label>
        <input
          id="notes"
          name="notes"
          type="text"
          [(ngModel)]="notes"
          placeholder="e.g., Weekly weigh-ins on Mondays"
        />

        <div class="summary-preview">
          <p><strong>Target Weight:</strong> {{ targetWeight }} lbs</p>
          <p *ngIf="currentWeight"><strong>Starting Weight:</strong> {{ currentWeight }} lbs</p>
        </div>

        <button type="button" (click)="step.set(1)">Back</button>
        <button type="button" (click)="saveGoal()">Save Goal</button>
      </div>
    </section>
  `,
})
export class GoalWizardComponent {
  private goalService = inject(GoalService);
  private router = inject(Router);

  step = signal<1 | 2>(1);
  targetWeight: number | null = this.goalService.targetWeight();
  currentWeight: number | null = this.goalService.latestEntry()?.weight ?? null;
  notes = '';

  nextStep(): void {
    if (this.targetWeight && this.targetWeight > 0) {
      this.step.set(2);
    }
  }

  saveGoal(): void {
    if (!this.targetWeight || this.targetWeight <= 0) return;

    this.goalService.updateGoal(this.targetWeight, this.currentWeight, this.notes);
    this.router.navigate(['/dashboard']);
  }
}