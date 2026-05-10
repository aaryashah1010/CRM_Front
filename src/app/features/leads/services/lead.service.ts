import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  Lead,
  LeadListFilters,
  LeadListResponse,
  LeadMetrics,
  LeadOptions,
  LeadPipelineStage,
  LeadStatus,
  ConvertLeadToQuotationRequest,
  ConvertLeadToQuotationResponse,
  SaveFollowUpRequest,
  SaveLeadRequest,
  UpdateLeadRequest,
} from '../models/lead.model';

@Injectable({ providedIn: 'root' })
export class LeadService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/leads`;

  listLeads(filters: LeadListFilters): Observable<LeadListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'updatedAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.source) params = params.set('source', filters.source);
    if (filters.priority) params = params.set('priority', filters.priority);
    if (filters.assignedTo) params = params.set('assignedTo', filters.assignedTo);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<LeadListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getLead(leadId: number): Observable<Lead> {
    return this.http
      .get<ApiResponse<Lead>>(`${this.apiUrl}/${leadId}`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<LeadMetrics> {
    return this.http
      .get<ApiResponse<LeadMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  getPipeline(): Observable<LeadPipelineStage[]> {
    return this.http
      .get<ApiResponse<LeadPipelineStage[]>>(`${this.apiUrl}/pipeline`)
      .pipe(map((response) => response.data));
  }

  getOptions(): Observable<LeadOptions> {
    return this.http
      .get<ApiResponse<LeadOptions>>(`${this.apiUrl}/options`)
      .pipe(map((response) => response.data));
  }

  createLead(payload: SaveLeadRequest): Observable<Lead> {
    return this.http
      .post<ApiResponse<Lead>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateLead(leadId: number, payload: UpdateLeadRequest): Observable<Lead> {
    return this.http
      .patch<ApiResponse<Lead>>(`${this.apiUrl}/${leadId}`, payload)
      .pipe(map((response) => response.data));
  }

  updateStatus(leadId: number, status: LeadStatus, lostReason?: string | null): Observable<Lead> {
    return this.http
      .post<ApiResponse<Lead>>(`${this.apiUrl}/${leadId}/status`, { status, lostReason })
      .pipe(map((response) => response.data));
  }

  createFollowUp(leadId: number, payload: SaveFollowUpRequest): Observable<Lead> {
    return this.http
      .post<ApiResponse<Lead>>(`${this.apiUrl}/${leadId}/follow-ups`, payload)
      .pipe(map((response) => response.data));
  }

  convertToQuotation(
    leadId: number,
    payload: ConvertLeadToQuotationRequest = {}
  ): Observable<ConvertLeadToQuotationResponse> {
    return this.http
      .post<ApiResponse<ConvertLeadToQuotationResponse>>(`${this.apiUrl}/${leadId}/convert-to-quotation`, payload)
      .pipe(map((response) => response.data));
  }
}
