import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  CreatePaymentRequest,
  Payment,
  PaymentListFilters,
  PaymentListResponse,
  PaymentResponse,
  PayableInward,
  VendorPayable,
} from '../models/payment.model';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/payments`;

  listPayments(filters: PaymentListFilters): Observable<PaymentListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.vendorId) params = params.set('vendorId', filters.vendorId);
    if (filters.purchaseOrderId) params = params.set('purchaseOrderId', filters.purchaseOrderId);
    if (filters.inwardId) params = params.set('inwardId', filters.inwardId);
    if (filters.paymentMode) params = params.set('paymentMode', filters.paymentMode);
    if (filters.status && filters.status !== 'all') params = params.set('status', filters.status);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);

    return this.http
      .get<ApiResponse<PaymentListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getPayment(paymentId: number): Observable<Payment> {
    return this.http
      .get<ApiResponse<Payment>>(`${this.apiUrl}/${paymentId}`)
      .pipe(map((response) => response.data));
  }

  getVendorPayable(
    vendorId: number,
    options: { purchaseOrderId?: number | null; inwardId?: number | null } = {}
  ): Observable<VendorPayable> {
    let params = new HttpParams();
    if (options.purchaseOrderId) params = params.set('purchaseOrderId', options.purchaseOrderId);
    if (options.inwardId) params = params.set('inwardId', options.inwardId);

    return this.http
      .get<ApiResponse<VendorPayable>>(`${this.apiUrl}/vendors/${vendorId}/payable`, { params })
      .pipe(map((response) => response.data));
  }

  listVendorPayableInwards(
    vendorId: number,
    options: { purchaseOrderId?: number | null } = {}
  ): Observable<PayableInward[]> {
    let params = new HttpParams();
    if (options.purchaseOrderId) params = params.set('purchaseOrderId', options.purchaseOrderId);

    return this.http
      .get<ApiResponse<PayableInward[]>>(`${this.apiUrl}/vendors/${vendorId}/inwards`, { params })
      .pipe(map((response) => response.data));
  }

  recordPayment(payload: CreatePaymentRequest): Observable<PaymentResponse> {
    return this.http
      .post<ApiResponse<PaymentResponse>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  reversePayment(paymentId: number): Observable<PaymentResponse> {
    return this.http
      .post<ApiResponse<PaymentResponse>>(`${this.apiUrl}/${paymentId}/reverse`, {})
      .pipe(map((response) => response.data));
  }
}
