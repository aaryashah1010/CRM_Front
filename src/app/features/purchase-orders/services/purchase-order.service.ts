import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  PurchaseOrder,
  PurchaseOrderListFilters,
  PurchaseOrderListResponse,
  PurchaseOrderMetrics,
  ReceivePurchaseOrderRequest,
  ReceivePurchaseOrderResponse,
  SavePurchaseOrderRequest,
  UpdatePurchaseOrderRequest,
} from '../models/purchase-order.model';

@Injectable({ providedIn: 'root' })
export class PurchaseOrderService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/purchase-orders`;

  listPurchaseOrders(filters: PurchaseOrderListFilters): Observable<PurchaseOrderListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.vendorId) params = params.set('vendorId', filters.vendorId);
    if (filters.status && filters.status !== 'all') params = params.set('status', filters.status);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);

    return this.http
      .get<ApiResponse<PurchaseOrderListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getPurchaseOrder(purchaseOrderId: number): Observable<PurchaseOrder> {
    return this.http
      .get<ApiResponse<PurchaseOrder>>(`${this.apiUrl}/${purchaseOrderId}`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<PurchaseOrderMetrics> {
    return this.http
      .get<ApiResponse<PurchaseOrderMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  createPurchaseOrder(payload: SavePurchaseOrderRequest): Observable<PurchaseOrder> {
    return this.http
      .post<ApiResponse<PurchaseOrder>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updatePurchaseOrder(purchaseOrderId: number, payload: UpdatePurchaseOrderRequest): Observable<PurchaseOrder> {
    return this.http
      .patch<ApiResponse<PurchaseOrder>>(`${this.apiUrl}/${purchaseOrderId}`, payload)
      .pipe(map((response) => response.data));
  }

  sendPurchaseOrder(purchaseOrderId: number): Observable<PurchaseOrder> {
    return this.http
      .post<ApiResponse<PurchaseOrder>>(`${this.apiUrl}/${purchaseOrderId}/send`, {})
      .pipe(map((response) => response.data));
  }

  cancelPurchaseOrder(purchaseOrderId: number): Observable<PurchaseOrder> {
    return this.http
      .post<ApiResponse<PurchaseOrder>>(`${this.apiUrl}/${purchaseOrderId}/cancel`, {})
      .pipe(map((response) => response.data));
  }

  receivePurchaseOrder(
    purchaseOrderId: number,
    payload: ReceivePurchaseOrderRequest
  ): Observable<ReceivePurchaseOrderResponse> {
    return this.http
      .post<ApiResponse<ReceivePurchaseOrderResponse>>(`${this.apiUrl}/${purchaseOrderId}/receive`, payload)
      .pipe(map((response) => response.data));
  }
}
