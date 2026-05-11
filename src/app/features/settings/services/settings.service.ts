import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/auth/auth.models';
import {
  CompanyProfile,
  CompanyProfilePayload,
  FinancialConfig,
  FinancialConfigPayload,
  InvoiceConfig,
  InvoiceConfigPayload,
  SettingsState,
} from '../models/settings.model';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/settings`;

  getSettings(): Observable<SettingsState> {
    return this.http
      .get<ApiResponse<SettingsState>>(this.apiUrl)
      .pipe(map((response) => response.data));
  }

  updateCompany(payload: CompanyProfilePayload): Observable<CompanyProfile> {
    return this.http
      .patch<ApiResponse<CompanyProfile>>(`${this.apiUrl}/company`, payload)
      .pipe(map((response) => response.data));
  }

  updateFinancial(payload: FinancialConfigPayload): Observable<FinancialConfig> {
    return this.http
      .patch<ApiResponse<FinancialConfig>>(`${this.apiUrl}/financial`, payload)
      .pipe(map((response) => response.data));
  }

  updateInvoice(payload: InvoiceConfigPayload): Observable<InvoiceConfig> {
    return this.http
      .patch<ApiResponse<InvoiceConfig>>(`${this.apiUrl}/invoice`, payload)
      .pipe(map((response) => response.data));
  }
}
