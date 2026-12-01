import { TestBed } from '@angular/core/testing';
import {
  HttpErrorResponse,
  provideHttpClient,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import {
  describe,
  beforeEach,
  afterEach,
  it,
  expect,
  vi,
} from 'vitest';

import { AuthService } from './auth.service';
import { WeightTrackerService } from './weight-tracker.service';

describe('WeightTrackerService', () => {
  const apiUrl = 'http://localhost/goal-tracker/api';

  let service: WeightTrackerService;
  let http: HttpTestingController;
  let updateStoredTargetWeight: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    updateStoredTargetWeight = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { updateStoredTargetWeight },
        },
      ],
    });

    service = TestBed.inject(WeightTrackerService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Ensure no HTTP requests were left unhandled.
    http.verify();
  });

  it('loads an unset target using the authenticated session', () => {
    const response = { target_weight: null, unit: 'lbs' as const };

    service.getTarget().subscribe(result => {
      expect(result).toEqual(response);
    });

    const request = http.expectOne(`${apiUrl}/target.php`);

    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);

    request.flush(response);
  });

  it('updates the target and notifies listeners after success', () => {
    const payload = { target_weight: 70, unit: 'kg' as const };
    let notifications = 0;

    service.changes$.subscribe(() => notifications++);
    service.updateTarget(payload).subscribe();

    const request = http.expectOne(`${apiUrl}/target.php`);

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(payload);
    expect(request.request.withCredentials).toBe(true);

    // Do not report success before the backend responds.
    expect(notifications).toBe(0);
    expect(updateStoredTargetWeight).not.toHaveBeenCalled();

    request.flush(payload);

    expect(updateStoredTargetWeight).toHaveBeenCalledWith(70);
    expect(notifications).toBe(1);
  });

  it('sends a weight entry with its unit, date and note', () => {
    const payload = {
      weight: 75.5,
      unit: 'kg' as const,
      logged_date: '2026-11-30',
      note: 'Morning measurement',
    };

    const response = {
      entry: { id: 1, ...payload },
    };

    let notifications = 0;

    service.changes$.subscribe(() => notifications++);
    service.addEntry(payload).subscribe(result => {
      expect(result).toEqual(response);
    });

    const request = http.expectOne(`${apiUrl}/entries.php`);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    expect(request.request.withCredentials).toBe(true);
    expect(notifications).toBe(0);

    request.flush(response, {
      status: 201,
      statusText: 'Created',
    });

    expect(notifications).toBe(1);
  });

  it('preserves API errors without announcing a successful change', () => {
    let notifications = 0;
    let receivedError: HttpErrorResponse | undefined;

    service.changes$.subscribe(() => notifications++);

    service.updateTarget({
      target_weight: 70,
      unit: 'kg',
    }).subscribe({
      error: error => receivedError = error,
    });

    const request = http.expectOne(`${apiUrl}/target.php`);

    request.flush(
      { error: 'Could not save target.' },
      { status: 500, statusText: 'Internal Server Error' }
    );

    expect(receivedError?.status).toBe(500);
    expect(receivedError?.error).toEqual({
      error: 'Could not save target.',
    });
    expect(notifications).toBe(0);
    expect(updateStoredTargetWeight).not.toHaveBeenCalled();
  });
});