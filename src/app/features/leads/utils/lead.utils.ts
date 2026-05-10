import { HttpErrorResponse } from '@angular/common/http';

import { LeadPriority, LeadSource, LeadStatus, SaveFollowUpRequest, SaveLeadRequest } from '../models/lead.model';

export interface LeadFormValue {
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCompany: string;
  source: LeadSource | '';
  priority: LeadPriority;
  status: LeadStatus;
  assignedTo: number;
  expectedValue: number;
  expectedCloseDate: string;
  notes: string;
  lostReason: string;
  isActive: boolean;
}

export interface FollowUpFormValue {
  followUpType: SaveFollowUpRequest['followUpType'];
  status: SaveFollowUpRequest['status'];
  scheduledAt: string;
  assignedTo: number;
  subject: string;
  notes: string;
  nextFollowUpDate: string;
}

const toNullable = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

export function buildLeadPayload(value: LeadFormValue): SaveLeadRequest {
  return {
    customerId: value.customerId || null,
    customerName: toNullable(value.customerName),
    customerEmail: toNullable(value.customerEmail),
    customerPhone: toNullable(value.customerPhone),
    customerCompany: toNullable(value.customerCompany),
    source: value.source || null,
    priority: value.priority,
    status: value.status,
    assignedTo: value.assignedTo || null,
    expectedValue: Number(value.expectedValue || 0),
    expectedCloseDate: toNullable(value.expectedCloseDate),
    notes: toNullable(value.notes),
    lostReason: value.status === 'lost' ? toNullable(value.lostReason) : null,
    isActive: value.isActive,
  };
}

export function buildFollowUpPayload(value: FollowUpFormValue): SaveFollowUpRequest {
  return {
    followUpType: value.followUpType,
    status: value.status,
    scheduledAt: value.scheduledAt,
    assignedTo: value.assignedTo || null,
    subject: toNullable(value.subject),
    notes: toNullable(value.notes),
    nextFollowUpDate: toNullable(value.nextFollowUpDate),
  };
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function formatDate(value: string | null): string {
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

export function labelize(value: string | null | undefined): string {
  if (!value) return 'Not set';
  return value.split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}
