import { LeadPriority, LeadStatus, PaginationMeta } from '../../leads/models/lead.model';

export type FollowUpType = 'call' | 'email' | 'meeting' | 'demo' | 'other';
export type FollowUpStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
export type FollowUpListStatus = 'all' | 'open' | 'upcoming' | 'overdue' | 'due_today' | FollowUpStatus;

export interface FollowUpAssignee {
  id: number;
  fullName: string;
  email: string | null;
  roleCode?: string;
}

export interface FollowUpLeadRef {
  id: number;
  leadNumber: string;
  customerId: number | null;
  customer: {
    id: number;
    name: string | null;
    code: string | null;
  } | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  customerCompany: string | null;
  priority: LeadPriority;
  status: LeadStatus;
  expectedValue: number;
  expectedCloseDate: string | null;
  assignedTo: number | null;
  assignee: FollowUpAssignee | null;
}

export interface FollowUp {
  id: number;
  leadId: number;
  followUpType: FollowUpType;
  status: FollowUpStatus;
  scheduledAt: string;
  completedAt: string | null;
  assignedTo: number | null;
  assignee: FollowUpAssignee | null;
  assignedToName: string | null;
  subject: string | null;
  notes: string | null;
  nextFollowUpDate: string | null;
  isOverdue: boolean;
  isDueToday: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
  updatedBy: number | null;
  lead: FollowUpLeadRef;
}

export interface FollowUpListFilters {
  page: number;
  limit: number;
  search?: string;
  leadId?: number | null;
  assignedTo?: number | null;
  followUpType?: 'all' | FollowUpType;
  status?: FollowUpListStatus;
  fromDate?: string | null;
  toDate?: string | null;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FollowUpListResponse {
  items: FollowUp[];
  pagination: PaginationMeta;
}

export interface FollowUpStatusMetric {
  status: FollowUpStatus;
  followUpCount: number;
}

export interface FollowUpTypeMetric {
  followUpType: FollowUpType;
  followUpCount: number;
}

export interface FollowUpMetrics {
  totalFollowUps: number;
  openFollowUps: number;
  completedFollowUps: number;
  cancelledFollowUps: number;
  overdueFollowUps: number;
  dueTodayFollowUps: number;
  completionRate: number;
  avgCompletionHours: number;
  byStatus: FollowUpStatusMetric[];
  byType: FollowUpTypeMetric[];
  priorityQueue: FollowUp[];
}

export interface FollowUpLeadOption {
  id: number;
  leadNumber: string;
  customerName: string | null;
  customerCompany: string | null;
  status: LeadStatus;
  priority: LeadPriority;
}

export interface FollowUpOptions {
  statuses: FollowUpStatus[];
  types: FollowUpType[];
  assignees: FollowUpAssignee[];
  leads: FollowUpLeadOption[];
}

export interface SaveFollowUpRequest {
  leadId: number;
  followUpType: FollowUpType;
  status: FollowUpStatus;
  scheduledAt: string;
  completedAt?: string | null;
  assignedTo?: number | null;
  subject?: string | null;
  notes?: string | null;
  nextFollowUpDate?: string | null;
  isActive?: boolean;
}

export type UpdateFollowUpRequest = Partial<SaveFollowUpRequest>;

export interface CompleteFollowUpRequest {
  completedAt?: string | null;
  notes?: string | null;
  nextFollowUpDate?: string | null;
}

export interface CancelFollowUpRequest {
  notes?: string | null;
}
