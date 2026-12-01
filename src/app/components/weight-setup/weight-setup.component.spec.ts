import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';
import {
  WeightSetupComponent,
  TargetWeightPayload,
} from './weight-setup.component';

describe('WeightSetupComponent', () => {
  let fixture: ComponentFixture<WeightSetupComponent>;
  let submitted: TargetWeightPayload[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WeightSetupComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(WeightSetupComponent);
    submitted = [];

    fixture.componentInstance.targetSubmitted.subscribe(value => {
      submitted.push(value);
    });

    fixture.detectChanges();
    await fixture.whenStable();
  });

  // Simulate typing into the target weight field.
  async function enterWeight(value: string): Promise<void> {
    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('#target-weight');

    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));

    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function submitForm(): Promise<void> {
    const form: HTMLFormElement =
      fixture.nativeElement.querySelector('form');

    form.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true })
    );

    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('does not submit an empty target weight', async () => {
    await enterWeight('');
    await submitForm();

    expect(submitted).toEqual([]);
    expect(
      fixture.nativeElement.querySelector('[role="alert"]')
    ).not.toBeNull();
  });

  it('does not submit a negative target weight', async () => {
    await enterWeight('-5');
    await submitForm();

    expect(submitted).toEqual([]);
  });

  it('submits a valid target weight with its unit', async () => {
    await enterWeight('65.5');
    await submitForm();

    expect(submitted).toEqual([
      {
        target_weight: 65.5,
        unit: 'lbs',
      },
    ]);
  });

  it('prevents submission while saving', async () => {
    await enterWeight('65.5');

    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    await fixture.whenStable();

    await submitForm();

    expect(submitted).toEqual([]);
    expect(
      fixture.nativeElement.querySelector('button').disabled
    ).toBe(true);
  });
});