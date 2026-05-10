import { HttpErrorResponse } from '@angular/common/http';

import { PurchaseOrderStatus, SavePurchaseOrderRequest } from '../models/purchase-order.model';

export type PurchaseOrderDisplayStatus = PurchaseOrderStatus | 'overdue';

export const PURCHASE_ORDER_STATUS_LABELS: Record<PurchaseOrderDisplayStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  partially_received: 'Partially Received',
  received: 'Received',
  cancelled: 'Cancelled',
  overdue: 'Overdue',
};

export const PURCHASE_ORDER_STATUS_TONES: Record<PurchaseOrderDisplayStatus, 'default' | 'info' | 'warning' | 'success' | 'danger'> = {
  draft: 'default',
  sent: 'info',
  partially_received: 'warning',
  received: 'success',
  cancelled: 'danger',
  overdue: 'danger',
};

export interface PurchaseOrderItemFormValue {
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

export interface PurchaseOrderFormValue {
  vendorId: number;
  orderDate: string;
  expectedDeliveryDate: string;
  paymentTermId: number | null;
  deliveryAddress: string;
  notes: string;
  assignedTo: number | null;
  items: PurchaseOrderItemFormValue[];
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

export function buildPurchaseOrderPayload(value: PurchaseOrderFormValue): SavePurchaseOrderRequest {
  return {
    vendorId: Number(value.vendorId),
    orderDate: value.orderDate,
    expectedDeliveryDate: toNullable(value.expectedDeliveryDate),
    paymentTermId: optionalId(value.paymentTermId),
    deliveryAddress: toNullable(value.deliveryAddress),
    notes: toNullable(value.notes),
    assignedTo: optionalId(value.assignedTo),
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

export function calculateLineTotals(item: Partial<PurchaseOrderItemFormValue>): LineTotals {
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

export function statusLabel(status: PurchaseOrderDisplayStatus): string {
  return PURCHASE_ORDER_STATUS_LABELS[status] ?? status;
}

export function statusTone(status: PurchaseOrderDisplayStatus): 'default' | 'info' | 'warning' | 'success' | 'danger' {
  return PURCHASE_ORDER_STATUS_TONES[status] ?? 'default';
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

export function formatVendorAddress(vendor: {
  addressLine1: string | null;
  addressLine2?: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
} | undefined): string {
  if (!vendor) return '';
  return [
    vendor.addressLine1,
    vendor.addressLine2,
    [vendor.city, vendor.state, vendor.pincode].filter(Boolean).join(', '),
    vendor.country,
  ].filter(Boolean).join('\n');
}

export function readHttpError(error: HttpErrorResponse): string {
  const body = error.error as { message?: string } | undefined;
  return body?.message || 'Request failed. Please try again.';
}
