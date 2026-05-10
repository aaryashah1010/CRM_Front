import { HttpErrorResponse } from '@angular/common/http';

import { SaveCategoryRequest } from '../models/category.model';

export interface CategoryFormValue {
  name: string;
  code: string;
  parentId: number;
  description: string;
  isActive: boolean;
}

const toNullable = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

export function buildCategoryPayload(value: CategoryFormValue): SaveCategoryRequest {
  return {
    name: value.name.trim(),
    code: value.code.trim(),
    parentId: value.parentId || null,
    description: toNullable(value.description),
    isActive: value.isActive,
  };
}

export function categoryInitials(name: string, fallback: string): string {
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

export function displayValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Not set';
  return String(value);
}
