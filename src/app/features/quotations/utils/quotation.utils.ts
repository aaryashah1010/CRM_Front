import { HttpErrorResponse } from '@angular/common/http';

import { QuotationStatus } from '../models/quotation.model';

export const STATUS_LABELS: Record<QuotationStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  approved: 'Approved',
  rejected: 'Rejected',
  expired: 'Expired',
  converted: 'Converted',
};

export const STATUS_TONES: Record<QuotationStatus, 'default' | 'info' | 'warning' | 'success' | 'danger' | 'accent'> = {
  draft: 'default',
  sent: 'info',
  approved: 'success',
  rejected: 'danger',
  expired: 'warning',
  converted: 'accent',
};

export function statusLabel(status: QuotationStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function statusTone(status: QuotationStatus): string {
  return STATUS_TONES[status] ?? 'default';
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatDateShort(value: string | null | undefined): string {
  if (!value) return 'Not set';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value: string | null | undefined): string {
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

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(baseIso: string, days: number): string {
  const date = new Date(baseIso);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Local preview of line totals — purely for display while the user types.
 * The server is the single source of truth for stored monetary values
 * (per backend-rules.md), so this is never sent back as authoritative.
 */
export interface PreviewItemInput {
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
}

export interface PreviewItemTotals {
  grossAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

export function previewItemTotals(item: PreviewItemInput): PreviewItemTotals {
  const quantity = Number(item.quantity || 0);
  const unitPrice = Number(item.unitPrice || 0);
  const discountPercent = Number(item.discountPercent || 0);
  const cgstRate = Number(item.cgstRate || 0);
  const sgstRate = Number(item.sgstRate || 0);
  const igstRate = Number(item.igstRate || 0);

  const grossAmount = round2(quantity * unitPrice);
  const discountAmount = round2((grossAmount * discountPercent) / 100);
  const taxableAmount = round2(grossAmount - discountAmount);
  const taxAmount = round2((taxableAmount * (cgstRate + sgstRate + igstRate)) / 100);
  const lineTotal = round2(taxableAmount + taxAmount);

  return { grossAmount, discountAmount, taxableAmount, taxAmount, lineTotal };
}

export interface PreviewOrderTotals {
  subtotalAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
}

export function previewOrderTotals(items: PreviewItemInput[]): PreviewOrderTotals {
  let subtotalAmount = 0;
  let discountAmount = 0;
  let taxableAmount = 0;
  let taxAmount = 0;

  for (const item of items) {
    const totals = previewItemTotals(item);
    subtotalAmount += totals.grossAmount;
    discountAmount += totals.discountAmount;
    taxableAmount += totals.taxableAmount;
    taxAmount += totals.taxAmount;
  }

  subtotalAmount = round2(subtotalAmount);
  discountAmount = round2(discountAmount);
  taxableAmount = round2(taxableAmount);
  taxAmount = round2(taxAmount);
  const totalAmount = Math.round(round2(taxableAmount + taxAmount));

  return { subtotalAmount, discountAmount, taxableAmount, taxAmount, totalAmount };
}
