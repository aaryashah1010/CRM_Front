export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
}

export interface EmployeeDepartment {
  id: number;
  name: string;
  code: string;
}

export interface LinkedUser {
  id: number;
  fullName: string;
  username: string;
  email: string;
}

// Returned by the list endpoint — excludes sensitive bank fields
export interface EmployeeSummary {
  id: number;
  departmentId: number | null;
  employeeCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  designation: string | null;
  dateOfJoining: string | null;
  city: string | null;
  state: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  department: EmployeeDepartment | null;
}

// Returned by the detail endpoint — extends summary with bank fields
export interface Employee extends EmployeeSummary {
  userId: number | null;
  dateOfBirth: string | null;
  gender: 'male' | 'female' | 'other' | null;
  address: string | null;
  pincode: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankIfscCode: string | null;
  bankBranch: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  user: LinkedUser | null;
}

export interface EmployeeListResponse {
  items: EmployeeSummary[];
  pagination: PaginationMeta;
}

export interface EmployeeListFilters {
  page: number;
  limit: number;
  search?: string;
  departmentId?: number;
  designation?: string;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface DepartmentDistribution {
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  employeeCount: number;
}

export interface UpcomingBirthday {
  id: number;
  fullName: string;
  employeeCode: string;
  designation: string | null;
  dateOfBirth: string;
}

export interface EmployeeMetrics {
  totalEmployees: number;
  activeEmployees: number;
  inactiveEmployees: number;
  newThisMonth: number;
  departmentDistribution: DepartmentDistribution[];
  upcomingBirthdays: UpcomingBirthday[];
}

export interface SaveEmployeeRequest {
  userId?: number | null;
  departmentId?: number | null;
  employeeCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  designation?: string | null;
  dateOfJoining?: string | null;
  dateOfBirth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankIfscCode?: string | null;
  bankBranch?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyContactRelation?: string | null;
  isActive: boolean;
}

export type UpdateEmployeeRequest = Partial<SaveEmployeeRequest>;
