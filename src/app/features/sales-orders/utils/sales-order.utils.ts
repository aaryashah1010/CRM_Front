import { HttpErrorResponse } from '@angular/common/http';

import { SalesOrderStatus } from '../models/sales-order.model';

export const STATUS_LABELS: Record<SalesOrderStatus, string> = {
  draft: 'Draft',
  confirmed: 'Confirmed',
  partially_dispatched: 'Partially Dispatched',
  dispatched: 'Dispatched',
  cancelled: 'Cancelled',
};

export const STATUS_TONES: Record<SalesOrderStatus, 'default' | 'info' | 'warning' | 'success' | 'danger'> = {
  draft: 'default',
  confirmed: 'info',
  partially_dispatched: 'warning',
  dispatched: 'success',
  cancelled: 'danger',
};

// Step order for the visual progress tracker on the detail page.
// 'cancelled' is rendered separately and not part of the linear flow.
export const STATUS_TIMELINE: SalesOrderStatus[] = [
  'draft',
  'confirmed',
  'partially_dispatched',
  'dispatched',
];

export function statusLabel(status: SalesOrderStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function statusTone(status: SalesOrderStatus): 'default' | 'info' | 'warning' | 'success' | 'danger' {
  return STATUS_TONES[status] ?? 'default';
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

export function formatDateShort(value: string | null): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value: string | null): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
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
