import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';
import {
  WeightEntryFormComponent,
  WeightEntryPayload,
} from './weight-entry-form.component';

describe('WeightEntryFormComponent', () => {
  let fixture: ComponentFixture<WeightEntryFormComponent>;
  let submitted: WeightEntryPayload[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WeightEntryFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(WeightEntryFormComponent);
    submitted = [];

    fixture.componentInstance.entrySubmitted.subscribe(value => {
      submitted.push(value);
    });

    fixture.detectChanges();
    await fixture.whenStable();
  });

  // Update real form controls through browser input events.
  async function enterValue(
    selector: string,
    value: string
  ): Promise<void> {
    const field: HTMLInputElement | HTMLTextAreaElement =
      fixture.nativeElement.querySelector(selector);

    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));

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

  it('does not submit an empty weight', async () => {
    await enterValue('#entry-weight', '');
    await submitForm();

    expect(submitted).toEqual([]);
  });

  it('does not submit a negative weight', async () => {
    await enterValue('#entry-weight', '-5');
    await submitForm();

    expect(submitted).toEqual([]);
  });

  it('does not submit an empty date', async () => {
    await enterValue('#entry-weight', '75.5');
    await enterValue('#entry-date', '');
    await submitForm();

    expect(submitted).toEqual([]);
  });

  it('rejects a future date', async () => {
    await enterValue('#entry-weight', '75.5');
    await enterValue('#entry-date', '2999-12-31');
    await submitForm();

    expect(submitted).toEqual([]);
    expect(fixture.componentInstance.validationError())
      .toContain('not in the future');
  });

  it('submits weight, unit, date and a trimmed note', async () => {
    await enterValue('#entry-weight', '75.5');
    await enterValue('#entry-date', '2026-01-15');
    await enterValue('#entry-note', '  Morning measurement  ');
    await submitForm();

    expect(submitted).toEqual([{
      weight: 75.5,
      unit: 'lbs',
      logged_date: '2026-01-15',
      note: 'Morning measurement',
    }]);
  });

  it('allows an entry without a note', async () => {
    await enterValue('#entry-weight', '75.5');
    await enterValue('#entry-date', '2026-01-15');
    await submitForm();

    expect(submitted).toEqual([{
      weight: 75.5,
      unit: 'lbs',
      logged_date: '2026-01-15',
      note: '',
    }]);
  });

  it('prevents submission while saving', async () => {
    await enterValue('#entry-weight', '75.5');

    fixture.componentRef.setInput('saving', true);
    fixture.detectChanges();
    await fixture.whenStable();

    await submitForm();

    expect(submitted).toEqual([]);
    expect(
      fixture.nativeElement.querySelector('button').disabled
    ).toBe(true);
  });

  it('submits the selected kg unit', async () => {
    await enterValue('#entry-weight', '75.5');
    await enterValue('#entry-date', '2026-01-15');

    const select: HTMLSelectElement =
      fixture.nativeElement.querySelector('#entry-unit');

    select.value = 'kg';
    select.dispatchEvent(new Event('change', { bubbles: true }));

    fixture.detectChanges();
    await fixture.whenStable();

    await submitForm();

    expect(submitted).toEqual([{
      weight: 75.5,
      unit: 'kg',
      logged_date: '2026-01-15',
      note: '',
    }]);
  });
});