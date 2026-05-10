import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  ConvertSalesOrderToInvoiceResponse,
  SalesOrder,
  SalesOrderListFilters,
  SalesOrderListResponse,
  SalesOrderMetrics,
  SaveSalesOrderRequest,
  UpdateSalesOrderRequest,
} from '../models/sales-order.model';

@Injectable({ providedIn: 'root' })
export class SalesOrderService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/sales-orders`;

  listSalesOrders(filters: SalesOrderListFilters): Observable<SalesOrderListResponse> {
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
      .get<ApiResponse<SalesOrderListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getSalesOrder(salesOrderId: number): Observable<SalesOrder> {
    return this.http
      .get<ApiResponse<SalesOrder>>(`${this.apiUrl}/${salesOrderId}`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<SalesOrderMetrics> {
    return this.http
      .get<ApiResponse<SalesOrderMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  createSalesOrder(payload: SaveSalesOrderRequest): Observable<SalesOrder> {
    return this.http
      .post<ApiResponse<SalesOrder>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateSalesOrder(salesOrderId: number, payload: UpdateSalesOrderRequest): Observable<SalesOrder> {
    return this.http
      .patch<ApiResponse<SalesOrder>>(`${this.apiUrl}/${salesOrderId}`, payload)
      .pipe(map((response) => response.data));
  }

  confirmSalesOrder(salesOrderId: number): Observable<SalesOrder> {
    return this.http
      .post<ApiResponse<SalesOrder>>(`${this.apiUrl}/${salesOrderId}/confirm`, {})
      .pipe(map((response) => response.data));
  }

  dispatchSalesOrder(salesOrderId: number): Observable<SalesOrder> {
    return this.http
      .post<ApiResponse<SalesOrder>>(`${this.apiUrl}/${salesOrderId}/dispatch`, {})
      .pipe(map((response) => response.data));
  }

  cancelSalesOrder(salesOrderId: number): Observable<SalesOrder> {
    return this.http
      .post<ApiResponse<SalesOrder>>(`${this.apiUrl}/${salesOrderId}/cancel`, {})
      .pipe(map((response) => response.data));
  }

  convertToInvoice(salesOrderId: number): Observable<ConvertSalesOrderToInvoiceResponse> {
    return this.http
      .post<ApiResponse<ConvertSalesOrderToInvoiceResponse>>(
        `${this.apiUrl}/${salesOrderId}/convert-to-invoice`,
        {}
      )
      .pipe(map((response) => response.data));
  }
}
