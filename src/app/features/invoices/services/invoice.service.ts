import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  Invoice,
  InvoiceListFilters,
  InvoiceListResponse,
  InvoiceMetrics,
  RecordReceiptRequest,
  RecordReceiptResponse,
  SaveInvoiceRequest,
  UpdateInvoiceRequest,
} from '../models/invoice.model';

@Injectable({ providedIn: 'root' })
export class InvoiceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/invoices`;

  listInvoices(filters: InvoiceListFilters): Observable<InvoiceListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.customerId) params = params.set('customerId', filters.customerId);
    if (filters.status && filters.status !== 'all') params = params.set('status', filters.status);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);

    return this.http
      .get<ApiResponse<InvoiceListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getInvoice(invoiceId: number): Observable<Invoice> {
    return this.http
      .get<ApiResponse<Invoice>>(`${this.apiUrl}/${invoiceId}`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<InvoiceMetrics> {
    return this.http
      .get<ApiResponse<InvoiceMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  createInvoice(payload: SaveInvoiceRequest): Observable<Invoice> {
    return this.http
      .post<ApiResponse<Invoice>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateInvoice(invoiceId: number, payload: UpdateInvoiceRequest): Observable<Invoice> {
    return this.http
      .patch<ApiResponse<Invoice>>(`${this.apiUrl}/${invoiceId}`, payload)
      .pipe(map((response) => response.data));
  }

  issueInvoice(invoiceId: number): Observable<Invoice> {
    return this.http
      .post<ApiResponse<Invoice>>(`${this.apiUrl}/${invoiceId}/issue`, {})
      .pipe(map((response) => response.data));
  }

  cancelInvoice(invoiceId: number): Observable<Invoice> {
    return this.http
      .post<ApiResponse<Invoice>>(`${this.apiUrl}/${invoiceId}/cancel`, {})
      .pipe(map((response) => response.data));
  }

  recordReceipt(invoiceId: number, payload: RecordReceiptRequest): Observable<RecordReceiptResponse> {
    return this.http
      .post<ApiResponse<RecordReceiptResponse>>(`${this.apiUrl}/${invoiceId}/receipts`, payload)
      .pipe(map((response) => response.data));
  }
}
