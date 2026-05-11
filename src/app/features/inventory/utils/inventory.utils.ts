import { HttpErrorResponse } from '@angular/common/http';

import { InventoryMovementType, InventoryStockStatus, StockAdjustmentRequest } from '../models/inventory.model';

export const STOCK_STATUS_LABELS: Record<InventoryStockStatus, string> = {
  in_stock: 'Healthy',
  low_stock: 'Low Stock',
  out_of_stock: 'Out of Stock',
};

export const MOVEMENT_TYPE_LABELS: Record<InventoryMovementType, string> = {
  inward: 'Inward',
  outward: 'Outward',
  adjustment_in: 'Adjustment In',
  adjustment_out: 'Adjustment Out',
  return_in: 'Return In',
  return_out: 'Return Out',
  opening: 'Opening',
};

export interface StockAdjustmentFormValue {
  productId: number;
  direction: 'in' | 'out';
  quantity: number;
  movementDate: string;
  remarks: string;
}

export function buildStockAdjustmentPayload(value: StockAdjustmentFormValue): StockAdjustmentRequest {
  return {
    productId: Number(value.productId),
    direction: value.direction,
    quantity: Number(value.quantity),
    movementDate: value.movementDate,
    remarks: String(value.remarks || '').trim(),
  };
}

export function stockStatusLabel(status: InventoryStockStatus): string {
  return STOCK_STATUS_LABELS[status] ?? status;
}

export function stockStatusTone(status: InventoryStockStatus): 'success' | 'warning' | 'danger' {
  if (status === 'low_stock') return 'warning';
  if (status === 'out_of_stock') return 'danger';
  return 'success';
}

export function movementTypeLabel(type: InventoryMovementType): string {
  return MOVEMENT_TYPE_LABELS[type] ?? type;
}

export function movementDirection(type: InventoryMovementType): 'in' | 'out' | 'neutral' {
  if (type.endsWith('_in') || type === 'inward' || type === 'opening') return 'in';
  if (type.endsWith('_out') || type === 'outward') return 'out';
  return 'neutral';
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatQuantity(value: number, unit = ''): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(value || 0);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatDateShort(value: string | null): string {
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
