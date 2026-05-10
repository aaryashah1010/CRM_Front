import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  CancelFollowUpRequest,
  CompleteFollowUpRequest,
  FollowUp,
  FollowUpListFilters,
  FollowUpListResponse,
  FollowUpMetrics,
  FollowUpOptions,
  SaveFollowUpRequest,
  UpdateFollowUpRequest,
} from '../models/followup.model';

@Injectable({ providedIn: 'root' })
export class FollowUpService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/followups`;

  listFollowUps(filters: FollowUpListFilters): Observable<FollowUpListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'scheduledAt')
      .set('sortOrder', filters.sortOrder || 'asc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.leadId) params = params.set('leadId', filters.leadId);
    if (filters.assignedTo) params = params.set('assignedTo', filters.assignedTo);
    if (filters.followUpType) params = params.set('followUpType', filters.followUpType);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<FollowUpListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getFollowUp(followUpId: number): Observable<FollowUp> {
    return this.http
      .get<ApiResponse<FollowUp>>(`${this.apiUrl}/${followUpId}`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<FollowUpMetrics> {
    return this.http
      .get<ApiResponse<FollowUpMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  getOptions(): Observable<FollowUpOptions> {
    return this.http
      .get<ApiResponse<FollowUpOptions>>(`${this.apiUrl}/options`)
      .pipe(map((response) => response.data));
  }

  createFollowUp(payload: SaveFollowUpRequest): Observable<FollowUp> {
    return this.http
      .post<ApiResponse<FollowUp>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateFollowUp(followUpId: number, payload: UpdateFollowUpRequest): Observable<FollowUp> {
    return this.http
      .patch<ApiResponse<FollowUp>>(`${this.apiUrl}/${followUpId}`, payload)
      .pipe(map((response) => response.data));
  }

  completeFollowUp(followUpId: number, payload: CompleteFollowUpRequest): Observable<FollowUp> {
    return this.http
      .post<ApiResponse<FollowUp>>(`${this.apiUrl}/${followUpId}/complete`, payload)
      .pipe(map((response) => response.data));
  }

  cancelFollowUp(followUpId: number, payload: CancelFollowUpRequest): Observable<FollowUp> {
    return this.http
      .post<ApiResponse<FollowUp>>(`${this.apiUrl}/${followUpId}/cancel`, payload)
      .pipe(map((response) => response.data));
  }

  deleteFollowUp(followUpId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${followUpId}`);
  }
}
