import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiResponse, AuthUser, LoginRequest, LoginResponse } from './auth.models';

const ACCESS_TOKEN_KEY = 'erp.accessToken';
const USER_KEY = 'erp.authUser';
const STORAGE_TYPE_KEY = 'erp.storageType';

type StorageType = 'local' | 'session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;
  private readonly userState = signal<AuthUser | null>(this.readStoredUser());

  readonly user = this.userState.asReadonly();

  constructor(private readonly http: HttpClient) {}

  login(payload: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${this.apiUrl}/login`, payload)
      .pipe(
        map((response) => response.data),
        tap((data) => this.persistSession(data, payload.remember)),
      );
  }

  loadProfile(): Observable<AuthUser> {
    return this.http.get<ApiResponse<AuthUser>>(`${this.apiUrl}/me`).pipe(
      map((response) => response.data),
      tap((user) => {
        this.userState.set(user);
        this.activeStorage().setItem(USER_KEY, JSON.stringify(user));
      }),
    );
  }

  logout(): void {
    this.clearStorage(localStorage);
    this.clearStorage(sessionStorage);
    this.userState.set(null);
  }

  getAccessToken(): string | null {
    return this.activeStorage().getItem(ACCESS_TOKEN_KEY);
  }

  isAuthenticated(): boolean {
    return Boolean(this.getAccessToken());
  }

  private persistSession(data: LoginResponse, remember: boolean): void {
    const storageType: StorageType = remember ? 'local' : 'session';
    const storage = storageType === 'local' ? localStorage : sessionStorage;

    this.clearStorage(localStorage);
    this.clearStorage(sessionStorage);

    storage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
    storage.setItem(USER_KEY, JSON.stringify(data.user));
    localStorage.setItem(STORAGE_TYPE_KEY, storageType);
    this.userState.set(data.user);
  }

  private activeStorage(): Storage {
    return localStorage.getItem(STORAGE_TYPE_KEY) === 'local' ? localStorage : sessionStorage;
  }

  private readStoredUser(): AuthUser | null {
    const rawUser = this.activeStorage().getItem(USER_KEY);
    if (!rawUser) return null;

    try {
      return JSON.parse(rawUser) as AuthUser;
    } catch {
      this.logout();
      return null;
    }
  }

  private clearStorage(storage: Storage): void {
    storage.removeItem(ACCESS_TOKEN_KEY);
    storage.removeItem(USER_KEY);
    if (storage === localStorage) {
      storage.removeItem(STORAGE_TYPE_KEY);
    }
  }
}
