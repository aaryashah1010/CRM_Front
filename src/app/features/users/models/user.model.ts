export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Role {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
}

export interface UserRole {
  id: number;
  name: string;
  code: string;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  username: string;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
  updatedBy: number | null;
  role: UserRole;
}

export interface UserListResponse {
  items: User[];
  pagination: PaginationMeta;
}

export interface UserMetrics {
  totalUsers: number;
  activeUsers: number;
  newThisMonth: number;
  dormantUsers: number;
  roleDistribution: RoleDistribution[];
}

export interface RoleDistribution {
  roleId: number;
  roleName: string;
  roleCode: string;
  userCount: number;
}

export interface UserListFilters {
  page: number;
  limit: number;
  search?: string;
  roleId?: number;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  username: string;
  password: string;
  roleId: number;
  phone: string | null;
  isActive: boolean;
}

export interface UpdateUserRequest {
  fullName?: string;
  email?: string;
  username?: string;
  roleId?: number;
  phone?: string | null;
  isActive?: boolean;
}
