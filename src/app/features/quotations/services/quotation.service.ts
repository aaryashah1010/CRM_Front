import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  ConvertToSalesOrderRequest,
  ConvertToSalesOrderResponse,
  Quotation,
  QuotationListFilters,
  QuotationListResponse,
  QuotationMetrics,
  SaveQuotationRequest,
  UpdateQuotationRequest,
} from '../models/quotation.model';

@Injectable({ providedIn: 'root' })
export class QuotationService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/quotations`;

  listQuotations(filters: QuotationListFilters): Observable<QuotationListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.customerId) params = params.set('customerId', filters.customerId);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);

    return this.http
      .get<ApiResponse<QuotationListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getQuotation(quotationId: number): Observable<Quotation> {
    return this.http
      .get<ApiResponse<Quotation>>(`${this.apiUrl}/${quotationId}`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<QuotationMetrics> {
    return this.http
      .get<ApiResponse<QuotationMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  createQuotation(payload: SaveQuotationRequest): Observable<Quotation> {
    return this.http
      .post<ApiResponse<Quotation>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateQuotation(quotationId: number, payload: UpdateQuotationRequest): Observable<Quotation> {
    return this.http
      .patch<ApiResponse<Quotation>>(`${this.apiUrl}/${quotationId}`, payload)
      .pipe(map((response) => response.data));
  }

  sendQuotation(quotationId: number): Observable<Quotation> {
    return this.http
      .post<ApiResponse<Quotation>>(`${this.apiUrl}/${quotationId}/send`, {})
      .pipe(map((response) => response.data));
  }

  approveQuotation(quotationId: number): Observable<Quotation> {
    return this.http
      .post<ApiResponse<Quotation>>(`${this.apiUrl}/${quotationId}/approve`, {})
      .pipe(map((response) => response.data));
  }

  rejectQuotation(quotationId: number): Observable<Quotation> {
    return this.http
      .post<ApiResponse<Quotation>>(`${this.apiUrl}/${quotationId}/reject`, {})
      .pipe(map((response) => response.data));
  }

  expireQuotation(quotationId: number): Observable<Quotation> {
    return this.http
      .post<ApiResponse<Quotation>>(`${this.apiUrl}/${quotationId}/expire`, {})
      .pipe(map((response) => response.data));
  }

  convertToSalesOrder(
    quotationId: number,
    payload: ConvertToSalesOrderRequest = {}
  ): Observable<ConvertToSalesOrderResponse> {
    return this.http
      .post<ApiResponse<ConvertToSalesOrderResponse>>(
        `${this.apiUrl}/${quotationId}/convert-to-sales-order`,
        payload
      )
      .pipe(map((response) => response.data));
  }
}
