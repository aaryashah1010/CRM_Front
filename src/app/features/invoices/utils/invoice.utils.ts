import { HttpErrorResponse } from '@angular/common/http';

import { InvoiceStatus, SaveInvoiceRequest } from '../models/invoice.model';

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  issued: 'Issued',
  partially_paid: 'Partially Paid',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
};

export const INVOICE_STATUS_TONES: Record<InvoiceStatus, 'default' | 'info' | 'warning' | 'success' | 'danger'> = {
  draft: 'default',
  issued: 'info',
  partially_paid: 'warning',
  paid: 'success',
  overdue: 'danger',
  cancelled: 'danger',
};

export interface InvoiceItemFormValue {
  productId: number | null;
  productNameSnapshot: string;
  skuSnapshot: string;
  hsnSacCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  sortOrder: number;
}

export interface InvoiceFormValue {
  customerId: number;
  invoiceDate: string;
  dueDate: string;
  paymentTermId: number | null;
  billingAddress: string;
  shippingAddress: string;
  customerGstSnapshot: string;
  notes: string;
  items: InvoiceItemFormValue[];
}

export interface LineTotals {
  subtotalAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  lineTotal: number;
}

const round2 = (value: number): number => Math.round(Number(value || 0) * 100) / 100;
const round3 = (value: number): number => Math.round(Number(value || 0) * 1000) / 1000;

const toNullable = (value: string | null | undefined): string | null => {
  const trimmed = String(value ?? '').trim();
  return trimmed ? trimmed : null;
};

const optionalId = (value: number | null | undefined): number | null => {
  const numeric = Number(value || 0);
  return numeric > 0 ? numeric : null;
};

export function buildInvoicePayload(value: InvoiceFormValue): SaveInvoiceRequest {
  return {
    customerId: Number(value.customerId),
    invoiceDate: value.invoiceDate,
    dueDate: value.dueDate,
    paymentTermId: optionalId(value.paymentTermId),
    billingAddress: toNullable(value.billingAddress),
    shippingAddress: toNullable(value.shippingAddress),
    customerGstSnapshot: toNullable(value.customerGstSnapshot),
    notes: toNullable(value.notes),
    items: value.items.map((item, index) => ({
      productId: optionalId(item.productId),
      productNameSnapshot: String(item.productNameSnapshot || '').trim(),
      skuSnapshot: toNullable(item.skuSnapshot),
      hsnSacCode: toNullable(item.hsnSacCode),
      quantity: round3(item.quantity),
      unit: String(item.unit || 'PCS').trim(),
      unitPrice: round2(item.unitPrice),
      discountPercent: round2(item.discountPercent),
      cgstRate: round2(item.cgstRate),
      sgstRate: round2(item.sgstRate),
      igstRate: round2(item.igstRate),
      sortOrder: index,
    })),
  };
}

export function calculateLineTotals(item: Partial<InvoiceItemFormValue>): LineTotals {
  const quantity = round3(Number(item.quantity || 0));
  const unitPrice = round2(Number(item.unitPrice || 0));
  const discountPercent = round2(Number(item.discountPercent || 0));
  const grossAmount = round2(quantity * unitPrice);
  const discountAmount = round2((grossAmount * discountPercent) / 100);
  const taxableAmount = round2(grossAmount - discountAmount);
  const taxRate = round2(Number(item.cgstRate || 0) + Number(item.sgstRate || 0) + Number(item.igstRate || 0));
  const taxAmount = round2((taxableAmount * taxRate) / 100);
  const lineTotal = round2(taxableAmount + taxAmount);

  return {
    subtotalAmount: grossAmount,
    discountAmount,
    taxableAmount,
    taxAmount,
    lineTotal,
  };
}

export function statusLabel(status: InvoiceStatus): string {
  return INVOICE_STATUS_LABELS[status] ?? status;
}

export function statusTone(status: InvoiceStatus): 'default' | 'info' | 'warning' | 'success' | 'danger' {
  return INVOICE_STATUS_TONES[status] ?? 'default';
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

export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return new Date().toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export function addDays(dateValue: string, days: number): string {
  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + Number(days || 0));
  return date.toISOString().slice(0, 10);
}

export function formatAddress(address: {
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
} | undefined): string {
  if (!address) return '';
  return [
    address.addressLine1,
    address.addressLine2,
    [address.city, address.state, address.pincode].filter(Boolean).join(', '),
    address.country,
  ].filter(Boolean).join('\n');
}

export function readHttpError(error: HttpErrorResponse): string {
  const body = error.error as { message?: string } | undefined;
  return body?.message || 'Request failed. Please try again.';
}
