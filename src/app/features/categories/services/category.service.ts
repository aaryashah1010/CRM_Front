import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  CategoryListFilters,
  CategoryListResponse,
  CategoryMetrics,
  CategoryOption,
  ProductCategory,
  SaveCategoryRequest,
  UpdateCategoryRequest,
} from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/categories`;

  listCategories(filters: CategoryListFilters): Observable<CategoryListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.parentId) params = params.set('parentId', filters.parentId);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<CategoryListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getCategory(categoryId: number): Observable<ProductCategory> {
    return this.http
      .get<ApiResponse<ProductCategory>>(`${this.apiUrl}/${categoryId}`)
      .pipe(map((response) => response.data));
  }

  getCategoryTree(): Observable<CategoryOption[]> {
    return this.http
      .get<ApiResponse<CategoryOption[]>>(`${this.apiUrl}/tree`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<CategoryMetrics> {
    return this.http
      .get<ApiResponse<CategoryMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  createCategory(payload: SaveCategoryRequest): Observable<ProductCategory> {
    return this.http
      .post<ApiResponse<ProductCategory>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateCategory(categoryId: number, payload: UpdateCategoryRequest): Observable<ProductCategory> {
    return this.http
      .patch<ApiResponse<ProductCategory>>(`${this.apiUrl}/${categoryId}`, payload)
      .pipe(map((response) => response.data));
  }

  activateCategory(categoryId: number): Observable<ProductCategory> {
    return this.http
      .post<ApiResponse<ProductCategory>>(`${this.apiUrl}/${categoryId}/activate`, {})
      .pipe(map((response) => response.data));
  }

  deactivateCategory(categoryId: number): Observable<ProductCategory> {
    return this.http
      .post<ApiResponse<ProductCategory>>(`${this.apiUrl}/${categoryId}/deactivate`, {})
      .pipe(map((response) => response.data));
  }
}
