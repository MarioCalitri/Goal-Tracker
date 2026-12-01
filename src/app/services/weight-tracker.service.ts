import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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
  entry: WeightEntry;
}

@Injectable({
  providedIn: 'root',
})
export class WeightTrackerService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  private readonly apiUrl = 'http://localhost/goal-tracker/api';

  private readonly changesSubject = new Subject<void>();

  // Dashboard and history can subscribe to refresh after a successful save.
  readonly changes$ = this.changesSubject.asObservable();

  // Read the saved target and its unit.
  getTarget(): Observable<TargetSettings> {
    return this.http.get<TargetSettings>(
      `${this.apiUrl}/target.php`,
      { withCredentials: true }
    );
  }

  // Update the target and synchronize the stored account information.
  updateTarget(payload: TargetUpdate): Observable<TargetSettings> {
    return this.http.put<TargetSettings>(
      `${this.apiUrl}/target.php`,
      payload,
      { withCredentials: true }
    ).pipe(
      tap(response => {
        this.auth.updateStoredTargetWeight(response.target_weight);
        this.changesSubject.next();
      })
    );
  }

  // Notify other components only after PHP confirms the new entry.
  addEntry(payload: WeightEntryInput): Observable<AddEntryResponse> {
    return this.http.post<AddEntryResponse>(
      `${this.apiUrl}/entries.php`,
      payload,
      { withCredentials: true }
    ).pipe(
      tap(() => this.changesSubject.next())
    );
  }
}