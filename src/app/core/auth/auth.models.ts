export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error: ApiError | null;
}

export interface ApiError {
  code: string;
  details: unknown;
}

export interface LoginRequest {
  identifier: string;
  password: string;
  remember: boolean;
}

export interface AuthRole {
  id: number;
  name: string;
  code: string;
}

export interface AuthUser {
  id: number;
  fullName: string;
  email: string;
  username: string;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  role: AuthRole;
  permissions: string[];
}

export interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUser;
}
