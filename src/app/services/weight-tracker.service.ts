import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, Subject, tap } from 'rxjs';
import { AuthService } from './auth.service';

export type WeightUnit = 'kg' | 'lbs';

export interface TargetSettings {
  target_weight: number | null;
  unit: WeightUnit;
}

export interface TargetUpdate {
  target_weight: number;
  unit: WeightUnit;
}

export interface WeightEntryInput {
  weight: number;
  unit: WeightUnit;
  logged_date: string;
  note: string;
}

export interface WeightEntry extends WeightEntryInput {
  id: number;
}

export interface AddEntryResponse {
  message?: string;
  entry: WeightEntry;
}

export interface EntriesResponse {
  entries: WeightEntry[];
}

export interface DeleteEntryResponse {
  message: string;
  id: number;
}

@Injectable({ providedIn: 'root' })
export class WeightTrackerService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = 'http://localhost/goal-tracker/api';
  private readonly changesSubject = new Subject<void>();

  /** Dashboard and history refresh after a successful create, update or delete. */
  readonly changes$ = this.changesSubject.asObservable();

  getTarget(): Observable<TargetSettings> {
    return this.http.get<TargetSettings>(`${this.apiUrl}/target.php`, {
      withCredentials: true,
    });
  }

  updateTarget(payload: TargetUpdate): Observable<TargetSettings> {
    return this.http.put<TargetSettings>(`${this.apiUrl}/target.php`, payload, {
      withCredentials: true,
    }).pipe(tap(response => {
      this.auth.updateStoredTargetWeight(response.target_weight);
      this.changesSubject.next();
    }));
  }

  addEntry(payload: WeightEntryInput): Observable<AddEntryResponse> {
    return this.http.post<AddEntryResponse>(`${this.apiUrl}/entries.php`, payload, {
      withCredentials: true,
    }).pipe(tap(() => this.changesSubject.next()));
  }

  updateEntry(id: number, payload: WeightEntryInput): Observable<AddEntryResponse> {
    return this.http.put<AddEntryResponse>(
      `${this.apiUrl}/entries.php`,
      { id, ...payload },
      { withCredentials: true },
    ).pipe(tap(() => this.changesSubject.next()));
  }

  /** Return only the authenticated user's entries (newest first from the API). */
  getEntries(): Observable<EntriesResponse> {
    return this.http.get<EntriesResponse>(`${this.apiUrl}/entries.php`, {
      withCredentials: true,
    });
  }

  /** The PHP endpoint checks both entry ID and the current session user ID. */
  deleteEntry(id: number): Observable<DeleteEntryResponse> {
    const params = new HttpParams().set('id', String(id));
    return this.http.delete<DeleteEntryResponse>(`${this.apiUrl}/entries.php`, {
      params,
      withCredentials: true,
    }).pipe(tap(() => this.changesSubject.next()));
  }
}