import { HttpErrorResponse } from '@angular/common/http';

import {
  FollowUp,
  FollowUpStatus,
  FollowUpType,
  SaveFollowUpRequest,
  UpdateFollowUpRequest,
} from '../models/followup.model';

export interface FollowUpFormValue {
  leadId: number;
  followUpType: FollowUpType;
  status: FollowUpStatus;
  scheduledAt: string;
  completedAt: string;
  assignedTo: number;
  subject: string;
  notes: string;
  nextFollowUpDate: string;
  isActive: boolean;
}

const toNullable = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

const toIsoDateTime = (value: string): string | null => {
  if (!value) return null;
  return new Date(value).toISOString();
};

export function buildFollowUpPayload(value: FollowUpFormValue): SaveFollowUpRequest {
  return {
    leadId: Number(value.leadId),
    followUpType: value.followUpType,
    status: value.status,
    scheduledAt: toIsoDateTime(value.scheduledAt) || value.scheduledAt,
    completedAt: toIsoDateTime(value.completedAt),
    assignedTo: value.assignedTo || null,
    subject: toNullable(value.subject),
    notes: toNullable(value.notes),
    nextFollowUpDate: toNullable(value.nextFollowUpDate),
    isActive: value.isActive,
  };
}

export function buildFollowUpUpdatePayload(value: FollowUpFormValue): UpdateFollowUpRequest {
  return buildFollowUpPayload(value);
}

export function toDateInput(value: string | null): string {
  if (!value) return '';
  return String(value).slice(0, 10);
}

export function toDateTimeInput(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function defaultDateTimeInput(): string {
  return toDateTimeInput(new Date().toISOString());
}

export function formatDate(value: string | null): string {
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

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export function labelize(value: string | null | undefined): string {
  if (!value) return 'Not set';
  return value.split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');
}

export function readHttpError(error: HttpErrorResponse): string {
  const body = error.error as { message?: string } | undefined;
  return body?.message || 'Request failed. Please try again.';
}

export function followUpIcon(type: FollowUpType): string {
  const icons: Record<FollowUpType, string> = {
    call: 'call',
    email: 'mail',
    meeting: 'groups',
    demo: 'co_present',
    other: 'event_note',
  };
  return icons[type] || 'event_note';
}

export function statusTone(followUp: Pick<FollowUp, 'status' | 'isOverdue' | 'isDueToday'>): string {
  if (followUp.status === 'completed') return 'success';
  if (followUp.status === 'cancelled') return 'muted';
  if (followUp.isOverdue) return 'danger';
  if (followUp.isDueToday) return 'warning';
  return 'info';
}
