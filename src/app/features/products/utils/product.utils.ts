import { HttpErrorResponse } from '@angular/common/http';

import { SaveProductRequest, StockAdjustmentRequest, StockStatus } from '../models/product.model';

export interface ProductFormValue {
  sku: string;
  name: string;
  categoryId: number;
  taxRateId: number;
  description: string;
  unit: string;
  hsnSacCode: string;
  sellingPrice: number;
  costPrice: number;
  reorderLevel: number;
  reorderQuantity: number;
  specificationsText: string;
  isActive: boolean;
  openingStock: number;
}

export interface StockAdjustmentFormValue {
  direction: 'in' | 'out';
  quantity: number;
  movementDate: string;
  remarks: string;
}

const toNullable = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

export function buildProductPayload(value: ProductFormValue): SaveProductRequest {
  const specifications = toNullable(value.specificationsText);
  return {
    sku: value.sku.trim(),
    name: value.name.trim(),
    categoryId: value.categoryId || null,
    taxRateId: value.taxRateId || null,
    description: toNullable(value.description),
    unit: toNullable(value.unit) || 'PCS',
    hsnSacCode: toNullable(value.hsnSacCode),
    sellingPrice: Number(value.sellingPrice || 0),
    costPrice: Number(value.costPrice || 0),
    reorderLevel: Number(value.reorderLevel || 0),
    reorderQuantity: Number(value.reorderQuantity || 0),
    specifications: specifications ? JSON.parse(specifications) as Record<string, unknown> : null,
    isActive: value.isActive,
    openingStock: Number(value.openingStock || 0),
  };
}

export function buildStockAdjustmentPayload(value: StockAdjustmentFormValue): StockAdjustmentRequest {
  return {
    direction: value.direction,
    quantity: Number(value.quantity || 0),
    movementDate: value.movementDate,
    remarks: value.remarks.trim(),
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatQuantity(value: number, unit?: string): string {
  return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value || 0)} ${unit || ''}`.trim();
}

export function readHttpError(error: HttpErrorResponse): string {
  const body = error.error as { message?: string } | undefined;
  return body?.message || 'Request failed. Please try again.';
}

export function stockStatusLabel(status: StockStatus): string {
  const labels: Record<StockStatus, string> = {
    in_stock: 'In stock',
    low_stock: 'Low stock',
    out_of_stock: 'Out of stock',
  };
  return labels[status];
}

export function productInitials(name: string, fallback: string): string {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || fallback.slice(0, 2).toUpperCase()
  );
}

export function stringifySpecs(value: Record<string, unknown> | null): string {
  return value ? JSON.stringify(value, null, 2) : '';
}
