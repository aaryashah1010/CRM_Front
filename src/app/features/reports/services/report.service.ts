import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/auth/auth.models';
import { ReportFilters, ReportOverview } from '../models/report.model';

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/reports`;

  getOverview(filters: ReportFilters = {}): Observable<ReportOverview> {
    let params = new HttpParams();
    if (filters.fromDate) params = params.set('fromDate', filters.fromDate);
    if (filters.toDate) params = params.set('toDate', filters.toDate);
    if (filters.topProductsLimit) params = params.set('topProductsLimit', filters.topProductsLimit);
    if (filters.topCustomersLimit) params = params.set('topCustomersLimit', filters.topCustomersLimit);

    return this.http
      .get<ApiResponse<ReportOverview>>(`${this.apiUrl}/overview`, { params })
      .pipe(map((response) => response.data));
  }
}
