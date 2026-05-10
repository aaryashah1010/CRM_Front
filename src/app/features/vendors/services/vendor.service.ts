import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  PaymentTerm,
  SaveVendorRequest,
  UpdateVendorRequest,
  Vendor,
  VendorLedger,
  VendorListFilters,
  VendorListResponse,
  VendorMetrics,
} from '../models/vendor.model';

@Injectable({ providedIn: 'root' })
export class VendorService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/vendors`;

  listVendors(filters: VendorListFilters): Observable<VendorListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.gstStatus) params = params.set('gstStatus', filters.gstStatus);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<VendorListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getVendor(vendorId: number): Observable<Vendor> {
    return this.http
      .get<ApiResponse<Vendor>>(`${this.apiUrl}/${vendorId}`)
      .pipe(map((response) => response.data));
  }

  getVendorLedger(vendorId: number): Observable<VendorLedger> {
    return this.http
      .get<ApiResponse<VendorLedger>>(`${this.apiUrl}/${vendorId}/ledger`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<VendorMetrics> {
    return this.http
      .get<ApiResponse<VendorMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  getPaymentTerms(): Observable<PaymentTerm[]> {
    return this.http
      .get<ApiResponse<PaymentTerm[]>>(`${this.apiUrl}/payment-terms`)
      .pipe(map((response) => response.data));
  }

  createVendor(payload: SaveVendorRequest): Observable<Vendor> {
    return this.http
      .post<ApiResponse<Vendor>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateVendor(vendorId: number, payload: UpdateVendorRequest): Observable<Vendor> {
    return this.http
      .patch<ApiResponse<Vendor>>(`${this.apiUrl}/${vendorId}`, payload)
      .pipe(map((response) => response.data));
  }

  activateVendor(vendorId: number): Observable<Vendor> {
    return this.http
      .post<ApiResponse<Vendor>>(`${this.apiUrl}/${vendorId}/activate`, {})
      .pipe(map((response) => response.data));
  }

  deactivateVendor(vendorId: number): Observable<Vendor> {
    return this.http
      .post<ApiResponse<Vendor>>(`${this.apiUrl}/${vendorId}/deactivate`, {})
      .pipe(map((response) => response.data));
  }
}
