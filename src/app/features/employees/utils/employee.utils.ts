import { HttpErrorResponse } from '@angular/common/http';

import { SaveEmployeeRequest } from '../models/employee.model';

type GenderValue = 'male' | 'female' | 'other' | null;

interface EmployeeFormValue {
  employeeCode: string;
  fullName: string;
  departmentId: number;
  designation: string;
  email: string;
  phone: string;
  dateOfJoining: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfscCode: string;
  bankBranch: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  isActive: boolean;
}

function toNullable(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function employeeInitials(fullName: string, fallback: string): string {
  return (
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || fallback.slice(0, 2).toUpperCase()
  );
}

export function formatEmployeeDate(value: string | null): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function readHttpError(error: HttpErrorResponse): string {
  const body = error.error as { message?: string } | undefined;
  return body?.message || 'Request failed. Please try again.';
}

export function displayEmployeeValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Not set';
  return String(value);
}

export function maskBankAccount(value: string | null): string {
  if (!value) return 'Not set';
  if (value.length <= 4) return value;
  return `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

export function buildEmployeePayload(value: EmployeeFormValue): SaveEmployeeRequest {
  return {
    employeeCode: value.employeeCode.trim(),
    fullName: value.fullName.trim(),
    departmentId: value.departmentId || null,
    designation: toNullable(value.designation),
    email: toNullable(value.email),
    phone: toNullable(value.phone),
    dateOfJoining: toNullable(value.dateOfJoining),
    dateOfBirth: toNullable(value.dateOfBirth),
    gender: toNullable(value.gender) as GenderValue,
    address: toNullable(value.address),
    city: toNullable(value.city),
    state: toNullable(value.state),
    pincode: toNullable(value.pincode),
    bankName: toNullable(value.bankName),
    bankAccountNumber: toNullable(value.bankAccountNumber),
    bankIfscCode: toNullable(value.bankIfscCode),
    bankBranch: toNullable(value.bankBranch),
    emergencyContactName: toNullable(value.emergencyContactName),
    emergencyContactPhone: toNullable(value.emergencyContactPhone),
    emergencyContactRelation: toNullable(value.emergencyContactRelation),
    isActive: value.isActive,
  };
}
