import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, Subject } from 'rxjs';
import { describe, it, expect, vi } from 'vitest';

import { WeightFormsComponent } from './weight-forms.component';
import { WeightSetupComponent } from
  '../weight-setup/weight-setup.component';
import { WeightEntryFormComponent } from
  '../weight-entry-form/weight-entry-form.component';

import {
  WeightTrackerService,
  TargetSettings,
  AddEntryResponse,
} from '../../services/weight-tracker.service';

describe('WeightFormsComponent', () => {
  async function setup() {
    const targetResponse = new Subject<TargetSettings>();
    const entryResponse = new Subject<AddEntryResponse>();

    const tracker = {
      getTarget: vi.fn(() => of({
        target_weight: 240,
        unit: 'lbs' as const,
      })),
      updateTarget: vi.fn(() => targetResponse.asObservable()),
      addEntry: vi.fn(() => entryResponse.asObservable()),
    };

    await TestBed.configureTestingModule({
      imports: [WeightFormsComponent],
      providers: [
        { provide: WeightTrackerService, useValue: tracker },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(WeightFormsComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    return { fixture, tracker, targetResponse, entryResponse };
  }

  it('populates the target form with the saved settings', async () => {
    const { fixture, tracker } = await setup();

    const form = fixture.debugElement.query(
      By.directive(WeightSetupComponent)
    ).componentInstance as WeightSetupComponent;

    expect(tracker.getTarget).toHaveBeenCalledOnce();
    expect(form.targetWeightValue).toBe(240);
    expect(form.selectedUnit).toBe('lbs');
  });

  it('connects target submission to the service and confirms success', async () => {
    const { fixture, tracker, targetResponse } = await setup();

    const form = fixture.debugElement.query(
      By.directive(WeightSetupComponent)
    ).componentInstance as WeightSetupComponent;

    const payload = { target_weight: 230, unit: 'lbs' as const };
    form.targetSubmitted.emit(payload);

    expect(tracker.updateTarget).toHaveBeenCalledWith(payload);
    expect(fixture.componentInstance.savingTarget()).toBe(true);
    expect(fixture.componentInstance.successMessage()).toBe('');

    targetResponse.next(payload);
    targetResponse.complete();

    expect(fixture.componentInstance.target()).toEqual(payload);
    expect(fixture.componentInstance.savingTarget()).toBe(false);
    expect(fixture.componentInstance.successMessage())
      .toContain('saved successfully');
  });

  it('connects entry submission and displays backend errors', async () => {
    const { fixture, tracker, entryResponse } = await setup();

    const form = fixture.debugElement.query(
      By.directive(WeightEntryFormComponent)
    ).componentInstance as WeightEntryFormComponent;

    const payload = {
      weight: 235,
      unit: 'lbs' as const,
      logged_date: '2026-11-30',
      note: '',
    };

    form.entrySubmitted.emit(payload);

    expect(tracker.addEntry).toHaveBeenCalledWith(payload);
    expect(fixture.componentInstance.savingEntry()).toBe(true);

    entryResponse.error({
      status: 400,
      error: { error: 'Invalid weight entry.' },
    });

    expect(fixture.componentInstance.entryError())
      .toBe('Invalid weight entry.');
    expect(fixture.componentInstance.savingEntry()).toBe(false);
    expect(fixture.componentInstance.successMessage()).toBe('');
  });
});