import { DecimalPipe } from '@angular/common';
import { Component, input } from '@angular/core';
import type { WeightUnit } from '../../services/weight-tracker.service';

export interface ProgressOverviewData {
  startingWeight: number | null;
  currentWeight: number | null;
  targetWeight: number | null;
  remainingWeight: number | null;
  progressPercent: number | null;
  unit: WeightUnit;
}

@Component({
  selector: 'app-progress-overview',
  standalone: true,
  imports: [DecimalPipe],
  templateUrl: './progress-overview.component.html',
  styleUrl: './progress-overview.component.css',
})
export class ProgressOverviewComponent {
  readonly summary = input.required<ProgressOverviewData>();
}
