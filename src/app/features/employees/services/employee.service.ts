import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  Department,
  Employee,
  EmployeeListFilters,
  EmployeeListResponse,
  EmployeeMetrics,
  SaveEmployeeRequest,
  UpdateEmployeeRequest,
} from '../models/employee.model';

@Injectable({ providedIn: 'root' })
export class EmployeeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/employees`;

  listEmployees(filters: EmployeeListFilters): Observable<EmployeeListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.departmentId) params = params.set('departmentId', filters.departmentId);
    if (filters.designation) params = params.set('designation', filters.designation);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<EmployeeListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getEmployee(employeeId: number): Observable<Employee> {
    return this.http
      .get<ApiResponse<Employee>>(`${this.apiUrl}/${employeeId}`)
      .pipe(map((response) => response.data));
  }

  getDepartments(): Observable<Department[]> {
    return this.http
      .get<ApiResponse<Department[]>>(`${this.apiUrl}/departments`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<EmployeeMetrics> {
    return this.http
      .get<ApiResponse<EmployeeMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  createEmployee(payload: SaveEmployeeRequest): Observable<Employee> {
    return this.http
      .post<ApiResponse<Employee>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateEmployee(employeeId: number, payload: UpdateEmployeeRequest): Observable<Employee> {
    return this.http
      .patch<ApiResponse<Employee>>(`${this.apiUrl}/${employeeId}`, payload)
      .pipe(map((response) => response.data));
  }

  activateEmployee(employeeId: number): Observable<Employee> {
    return this.http
      .post<ApiResponse<Employee>>(`${this.apiUrl}/${employeeId}/activate`, {})
      .pipe(map((response) => response.data));
  }

  deactivateEmployee(employeeId: number): Observable<Employee> {
    return this.http
      .post<ApiResponse<Employee>>(`${this.apiUrl}/${employeeId}/deactivate`, {})
      .pipe(map((response) => response.data));
  }
}
