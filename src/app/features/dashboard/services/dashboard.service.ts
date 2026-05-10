import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/auth/auth.models';
import {
  ActivityEntry,
  BestSellingProduct,
  DashboardData,
  DashboardSummary,
  LowStockProduct,
  MonthlySales,
  SalesTrend,
  TopCustomer,
} from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/dashboard`;

  getDashboard(): Observable<DashboardData> {
    return this.http
      .get<ApiResponse<DashboardData>>(this.apiUrl)
      .pipe(map((response) => response.data));
  }

  getSummary(days = 30): Observable<DashboardSummary> {
    return this.http
      .get<ApiResponse<DashboardSummary>>(`${this.apiUrl}/summary`, {
        params: new HttpParams().set('days', days),
      })
      .pipe(map((response) => response.data));
  }

  getTopCustomers(limit = 5, days = 90): Observable<TopCustomer[]> {
    return this.http
      .get<ApiResponse<TopCustomer[]>>(`${this.apiUrl}/top-customers`, {
        params: new HttpParams().set('limit', limit).set('days', days),
      })
      .pipe(map((response) => response.data));
  }

  getLowStock(limit = 10): Observable<LowStockProduct[]> {
    return this.http
      .get<ApiResponse<LowStockProduct[]>>(`${this.apiUrl}/low-stock`, {
        params: new HttpParams().set('limit', limit),
      })
      .pipe(map((response) => response.data));
  }

  getRecentActivity(limit = 10): Observable<ActivityEntry[]> {
    return this.http
      .get<ApiResponse<ActivityEntry[]>>(`${this.apiUrl}/recent-activity`, {
        params: new HttpParams().set('limit', limit),
      })
      .pipe(map((response) => response.data));
  }

  getSalesTrend(days = 30): Observable<SalesTrend> {
    return this.http
      .get<ApiResponse<SalesTrend>>(`${this.apiUrl}/sales-trend`, {
        params: new HttpParams().set('days', days),
      })
      .pipe(map((response) => response.data));
  }

  getBestSellingProducts(limit = 5, days = 90): Observable<BestSellingProduct[]> {
    return this.http
      .get<ApiResponse<BestSellingProduct[]>>(`${this.apiUrl}/best-selling-products`, {
        params: new HttpParams().set('limit', limit).set('days', days),
      })
      .pipe(map((response) => response.data));
  }

  getMonthlySales(months = 7): Observable<MonthlySales> {
    return this.http
      .get<ApiResponse<MonthlySales>>(`${this.apiUrl}/monthly-sales`, {
        params: new HttpParams().set('months', months),
      })
      .pipe(map((response) => response.data));
  }
}
