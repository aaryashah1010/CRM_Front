import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  Product,
  ProductListFilters,
  ProductListResponse,
  ProductMetrics,
  SaveProductRequest,
  StockAdjustmentRequest,
  TaxRate,
  UpdateProductRequest,
} from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/products`;

  listProducts(filters: ProductListFilters): Observable<ProductListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.categoryId) params = params.set('categoryId', filters.categoryId);
    if (filters.taxRateId) params = params.set('taxRateId', filters.taxRateId);
    if (filters.stockStatus) params = params.set('stockStatus', filters.stockStatus);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<ProductListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getProduct(productId: number): Observable<Product> {
    return this.http
      .get<ApiResponse<Product>>(`${this.apiUrl}/${productId}`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<ProductMetrics> {
    return this.http
      .get<ApiResponse<ProductMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  getTaxRates(): Observable<TaxRate[]> {
    return this.http
      .get<ApiResponse<TaxRate[]>>(`${this.apiUrl}/tax-rates`)
      .pipe(map((response) => response.data));
  }

  createProduct(payload: SaveProductRequest): Observable<Product> {
    return this.http
      .post<ApiResponse<Product>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateProduct(productId: number, payload: UpdateProductRequest): Observable<Product> {
    return this.http
      .patch<ApiResponse<Product>>(`${this.apiUrl}/${productId}`, payload)
      .pipe(map((response) => response.data));
  }

  activateProduct(productId: number): Observable<Product> {
    return this.http
      .post<ApiResponse<Product>>(`${this.apiUrl}/${productId}/activate`, {})
      .pipe(map((response) => response.data));
  }

  deactivateProduct(productId: number): Observable<Product> {
    return this.http
      .post<ApiResponse<Product>>(`${this.apiUrl}/${productId}/deactivate`, {})
      .pipe(map((response) => response.data));
  }

  adjustStock(productId: number, payload: StockAdjustmentRequest): Observable<Product> {
    return this.http
      .post<ApiResponse<Product>>(`${this.apiUrl}/${productId}/stock-adjustments`, payload)
      .pipe(map((response) => response.data));
  }
}
