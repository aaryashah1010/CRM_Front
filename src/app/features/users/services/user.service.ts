import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ApiResponse } from '../../../core/auth/auth.models';
import { environment } from '../../../../environments/environment';
import {
  CreateUserRequest,
  Role,
  UpdateUserRequest,
  User,
  UserListFilters,
  UserListResponse,
  UserMetrics,
} from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/users`;

  listUsers(filters: UserListFilters): Observable<UserListResponse> {
    let params = new HttpParams()
      .set('page', filters.page)
      .set('limit', filters.limit)
      .set('sortBy', filters.sortBy || 'createdAt')
      .set('sortOrder', filters.sortOrder || 'desc');

    if (filters.search) params = params.set('search', filters.search);
    if (filters.roleId) params = params.set('roleId', filters.roleId);
    if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive);

    return this.http
      .get<ApiResponse<UserListResponse>>(this.apiUrl, { params })
      .pipe(map((response) => response.data));
  }

  getRoles(): Observable<Role[]> {
    return this.http
      .get<ApiResponse<Role[]>>(`${this.apiUrl}/roles`)
      .pipe(map((response) => response.data));
  }

  getMetrics(): Observable<UserMetrics> {
    return this.http
      .get<ApiResponse<UserMetrics>>(`${this.apiUrl}/metrics`)
      .pipe(map((response) => response.data));
  }

  createUser(payload: CreateUserRequest): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(this.apiUrl, payload)
      .pipe(map((response) => response.data));
  }

  updateUser(userId: number, payload: UpdateUserRequest): Observable<User> {
    return this.http
      .patch<ApiResponse<User>>(`${this.apiUrl}/${userId}`, payload)
      .pipe(map((response) => response.data));
  }

  activateUser(userId: number): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(`${this.apiUrl}/${userId}/activate`, {})
      .pipe(map((response) => response.data));
  }

  deactivateUser(userId: number): Observable<User> {
    return this.http
      .post<ApiResponse<User>>(`${this.apiUrl}/${userId}/deactivate`, {})
      .pipe(map((response) => response.data));
  }

  resetPassword(userId: number, password: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${userId}/reset-password`, { password });
  }
}
