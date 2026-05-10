import { HttpErrorResponse } from '@angular/common/http';

import { SaveVendorRequest } from '../models/vendor.model';

export interface VendorFormValue {
  vendorCode: string;
  name: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  gstNumber: string;
  panNumber: string;
  paymentTermId: number;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfscCode: string;
  bankBranch: string;
  notes: string;
  isActive: boolean;
}

const toNullable = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

export function buildVendorPayload(value: VendorFormValue): SaveVendorRequest {
  return {
    vendorCode: value.vendorCode.trim(),
    name: value.name.trim(),
    email: toNullable(value.email),
    phone: toNullable(value.phone),
    mobile: toNullable(value.mobile),
    website: toNullable(value.website),
    gstNumber: toNullable(value.gstNumber),
    panNumber: toNullable(value.panNumber),
    paymentTermId: value.paymentTermId || null,
    addressLine1: toNullable(value.addressLine1),
    addressLine2: toNullable(value.addressLine2),
    city: toNullable(value.city),
    state: toNullable(value.state),
    pincode: toNullable(value.pincode),
    country: toNullable(value.country) || 'India',
    bankName: toNullable(value.bankName),
    bankAccountNumber: toNullable(value.bankAccountNumber),
    bankIfscCode: toNullable(value.bankIfscCode),
    bankBranch: toNullable(value.bankBranch),
    notes: toNullable(value.notes),
    isActive: value.isActive,
  };
}

export function vendorInitials(name: string, fallback: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || fallback.slice(0, 2).toUpperCase()
  );
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatVendorDate(value: string | null): string {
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

export function displayValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Not set';
  return String(value);
}

export function gstStatus(gstNumber: string | null): 'Registered' | 'Unregistered' {
  return gstNumber ? 'Registered' : 'Unregistered';
}

export function maskBankAccount(value: string | null): string {
  if (!value) return 'Not set';
  if (value.length <= 4) return value;
  return `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}
