import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  Customer,
  CustomerLedger,
  CustomerListFilters,
  CustomerListResponse,
  CustomerMetrics,
  PaymentTerm,
  SaveCustomerRequest,
  UpdateCustomerRequest,
} from '../models/customer.model';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/customers`;

  listCustomers(filters: CustomerListFilters): Observable<CustomerListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.gstStatus) params = params.set('gstStatus', filters.gstStatus);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);
    if (filters.minCreditLimit !== undefined) params = params.set('minCreditLimit', filters.minCreditLimit);
    if (filters.maxCreditLimit !== undefined) params = params.set('maxCreditLimit', filters.maxCreditLimit);

    return this.http
      .get<ApiResponse<CustomerListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getCustomer(customerId: number): Observable<Customer> {
    return this.http
      .get<ApiResponse<Customer>>(`${this.apiUrl}/${customerId}`)
      .pipe(map((response) => response.data));
  }

  getCustomerLedger(customerId: number): Observable<CustomerLedger> {
    return this.http
      .get<ApiResponse<CustomerLedger>>(`${this.apiUrl}/${customerId}/ledger`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<CustomerMetrics> {
    return this.http
      .get<ApiResponse<CustomerMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  getPaymentTerms(): Observable<PaymentTerm[]> {
    return this.http
      .get<ApiResponse<PaymentTerm[]>>(`${this.apiUrl}/payment-terms`)
      .pipe(map((response) => response.data));
  }

  createCustomer(payload: SaveCustomerRequest): Observable<Customer> {
    return this.http
      .post<ApiResponse<Customer>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateCustomer(customerId: number, payload: UpdateCustomerRequest): Observable<Customer> {
    return this.http
      .patch<ApiResponse<Customer>>(`${this.apiUrl}/${customerId}`, payload)
      .pipe(map((response) => response.data));
  }

  activateCustomer(customerId: number): Observable<Customer> {
    return this.http
      .post<ApiResponse<Customer>>(`${this.apiUrl}/${customerId}/activate`, {})
      .pipe(map((response) => response.data));
  }

  deactivateCustomer(customerId: number): Observable<Customer> {
    return this.http
      .post<ApiResponse<Customer>>(`${this.apiUrl}/${customerId}/deactivate`, {})
      .pipe(map((response) => response.data));
  }
}
