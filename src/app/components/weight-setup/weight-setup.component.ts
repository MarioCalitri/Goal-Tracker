import { Component, effect, input, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import type { WeightUnit } from '../../services/weight-tracker.service';
export interface TargetWeightPayload {
  target_weight: number;
  unit: WeightUnit;
}

@Component({
  selector: 'app-weight-setup',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="weight-setup" aria-labelledby="target-heading">
      <h2 id="target-heading">Your Target Weight</h2>
      <p>Set or update the weight you want to reach.</p>

      @if (errorMessage()) {
        <p role="alert">{{ errorMessage() }}</p>
      }

      @if (validationError()) {
        <p role="alert">{{ validationError() }}</p>
      }

      <form #targetForm="ngForm" (ngSubmit)="onSubmit(targetForm)">
       <label for="target-weight">
  Target weight ({{ selectedUnit }})
</label>
        <input
          type="number"
          id="target-weight"
          name="targetWeight"
          [(ngModel)]="targetWeightValue"
          #weightField="ngModel"
          required
          min="1"
          step="0.1"
          placeholder="Enter your target weight"
          [disabled]="saving()"
          [attr.aria-invalid]="
            weightField.invalid && weightField.touched ? 'true' : null
          "
          aria-describedby="target-help"
        />

        <p id="target-help">
          Enter a positive number. Decimals are allowed.
        </p>

        @if (weightField.invalid && weightField.touched) {
          <p role="alert">Enter a target weight of at least 1.</p>
        }
<label for="target-unit">Weight unit</label>

<select
  id="target-unit"
  name="targetUnit"
  [(ngModel)]="selectedUnit"
  [disabled]="saving()"
  required
>
  <option value="lbs">Pounds (lbs)</option>
  <option value="kg">Kilograms (kg)</option>
</select>
        <button
          type="submit"
          [disabled]="targetForm.invalid || saving()"
        >
          {{
            saving()
              ? 'Saving…'
              : targetWeight() === null
                ? 'Set Target'
                : 'Update Target'
          }}
        </button>
      </form>
    </section>
  `,
  styleUrl: './weight-setup.component.css',
})
export class WeightSetupComponent {
  // The parent supplies the saved target, unit and request state.
  readonly targetWeight = input<number | null>(null);
  readonly unit = input<WeightUnit>('lbs');
selectedUnit: WeightUnit = 'lbs';
  readonly saving = input(false);
  readonly errorMessage = input('');

  // Emit the agreed payload; the API connection will be added later.
  readonly targetSubmitted = output<TargetWeightPayload>();

  readonly validationError = signal('');
  targetWeightValue: number | null = null;

  constructor() {
    // Populate the form when the saved target becomes available.
   effect(() => {
  this.targetWeightValue = this.targetWeight();
  this.selectedUnit = this.unit();
});
  }

  onSubmit(form: NgForm): void {
    if (this.saving()) {
      return;
    }

    this.validationError.set('');

    const value = this.targetWeightValue;

    if (
      form.invalid ||
      value === null ||
      !Number.isFinite(value) ||
      value < 1
    ) {
      form.control.markAllAsTouched();
      this.validationError.set('Enter a valid target weight of at least 1.');
      return;
    }
this.targetSubmitted.emit({
  target_weight: value,
  unit: this.selectedUnit,
});
  }}