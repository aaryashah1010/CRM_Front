import { HttpErrorResponse } from '@angular/common/http';

import { CustomerAddress, SaveCustomerRequest } from '../models/customer.model';

export interface CustomerFormValue {
  customerCode: string;
  name: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  gstNumber: string;
  panNumber: string;
  paymentTermId: number;
  creditLimit: number;
  notes: string;
  isActive: boolean;
  billingAddressLine1: string;
  billingAddressLine2: string;
  billingCity: string;
  billingState: string;
  billingPincode: string;
  billingCountry: string;
  shippingAddressLine1: string;
  shippingAddressLine2: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  shippingCountry: string;
}

const toNullable = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const buildAddress = (
  type: 'billing' | 'shipping',
  line1: string,
  line2: string,
  city: string,
  state: string,
  pincode: string,
  country: string
): CustomerAddress | null => {
  if (!line1.trim() || !city.trim() || !state.trim() || !pincode.trim()) return null;
  return {
    addressType: type,
    addressLine1: line1.trim(),
    addressLine2: toNullable(line2),
    city: city.trim(),
    state: state.trim(),
    pincode: pincode.trim(),
    country: country.trim() || 'India',
    isDefault: true,
  };
};

export function buildCustomerPayload(value: CustomerFormValue): SaveCustomerRequest {
  const addresses = [
    buildAddress(
      'billing',
      value.billingAddressLine1,
      value.billingAddressLine2,
      value.billingCity,
      value.billingState,
      value.billingPincode,
      value.billingCountry
    ),
    buildAddress(
      'shipping',
      value.shippingAddressLine1,
      value.shippingAddressLine2,
      value.shippingCity,
      value.shippingState,
      value.shippingPincode,
      value.shippingCountry
    ),
  ].filter((address): address is CustomerAddress => Boolean(address));

  return {
    customerCode: value.customerCode.trim(),
    name: value.name.trim(),
    email: toNullable(value.email),
    phone: toNullable(value.phone),
    mobile: toNullable(value.mobile),
    website: toNullable(value.website),
    gstNumber: toNullable(value.gstNumber),
    panNumber: toNullable(value.panNumber),
    paymentTermId: value.paymentTermId || null,
    creditLimit: Number(value.creditLimit || 0),
    notes: toNullable(value.notes),
    isActive: value.isActive,
    addresses,
  };
}

export function customerInitials(name: string, fallback: string): string {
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

export function formatCustomerDate(value: string | null): string {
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

export function creditHealth(creditLimit: number, outstandingAmount: number): 'Clean' | 'Stable' | 'Over Limit' {
  if (outstandingAmount <= 0) return 'Clean';
  if (creditLimit > 0 && outstandingAmount > creditLimit) return 'Over Limit';
  return 'Stable';
}

export function addressLines(address: CustomerAddress | undefined): string[] {
  if (!address) return ['Not set'];
  return [
    address.addressLine1,
    address.addressLine2 || '',
    `${address.city}, ${address.state} ${address.pincode}`,
    address.country,
  ].filter(Boolean);
}
