import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  InventoryItem,
  InventoryListFilters,
  InventoryListResponse,
  InventoryMetrics,
  InventoryMovementFilters,
  InventoryMovementListResponse,
  StockAdjustmentRequest,
} from '../models/inventory.model';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/inventory`;

  listInventory(filters: InventoryListFilters): Observable<InventoryListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'updatedAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.categoryId) params = params.set('categoryId', filters.categoryId);
    if (filters.stockStatus && filters.stockStatus !== 'all') params = params.set('stockStatus', filters.stockStatus);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<InventoryListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<InventoryMetrics> {
    return this.http
      .get<ApiResponse<InventoryMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  listMovements(filters: InventoryMovementFilters): Observable<InventoryMovementListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.productId) params = params.set('productId', filters.productId);
    if (filters.movementType && filters.movementType !== 'all') params = params.set('movementType', filters.movementType);
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);

    return this.http
      .get<ApiResponse<InventoryMovementListResponse>>(`${this.apiUrl}/movements`, { params })
      .pipe(map((response) => response.data));
  }

  adjustStock(payload: StockAdjustmentRequest): Observable<InventoryItem> {
    return this.http
      .post<ApiResponse<InventoryItem>>(`${this.apiUrl}/adjustments`, payload)
      .pipe(map((response) => response.data));
  }
}
