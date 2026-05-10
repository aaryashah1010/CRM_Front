import { HttpErrorResponse } from '@angular/common/http';

import { PaymentMode, PaymentStatus } from '../models/payment.model';

export const PAYMENT_MODE_OPTIONS: ReadonlyArray<{ value: PaymentMode; label: string }> = [
  { value: 'cash', label: 'Cash' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'neft', label: 'NEFT' },
  { value: 'rtgs', label: 'RTGS' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'other', label: 'Other' },
];

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, 'default' | 'info' | 'warning' | 'success' | 'danger'> = {
  pending: 'warning',
  completed: 'success',
  failed: 'danger',
  reversed: 'default',
};

export function paymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'pending': return 'Pending';
    case 'completed': return 'Completed';
    case 'failed': return 'Failed';
    case 'reversed': return 'Reversed';
    default: return status;
  }
}

export function paymentStatusTone(status: PaymentStatus): 'default' | 'info' | 'warning' | 'success' | 'danger' {
  return PAYMENT_STATUS_TONES[status] ?? 'default';
}

export function paymentModeLabel(mode: PaymentMode): string {
  return PAYMENT_MODE_OPTIONS.find((option) => option.value === mode)?.label ?? mode;
}

export function requiresChequeNumber(mode: PaymentMode): boolean {
  return mode === 'cheque';
}

export function requiresTransactionReference(mode: PaymentMode): boolean {
  return mode === 'neft' || mode === 'rtgs' || mode === 'upi' || mode === 'bank_transfer';
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatDateShort(value: string | null): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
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

export function readHttpError(error: HttpErrorResponse): string {
  const body = error.error as { message?: string } | undefined;
  return body?.message || 'Request failed. Please try again.';
}
