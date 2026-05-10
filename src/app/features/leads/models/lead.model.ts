export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'lost' | 'converted';
export type LeadSource = 'website' | 'referral' | 'cold_call' | 'email' | 'social_media' | 'exhibition' | 'other';
export type LeadPriority = 'low' | 'medium' | 'high';
export type FollowUpType = 'call' | 'email' | 'meeting' | 'demo' | 'other';
export type FollowUpStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface LeadAssignee {
  id: number;
  fullName: string;
  email: string | null;
  roleCode?: string;
}

export interface LeadCustomerRef {
  id: number;
  name: string;
  code: string;
}

export interface CustomerOption {
  id: number;
  customerCode: string;
  name: string;
  email: string | null;
  phone: string | null;
}

export interface LeadQuotationRef {
  id: number;
  quotationNumber: string;
  status: string;
  totalAmount: number;
}

export interface LeadSummary {
  id: number;
  leadNumber: string;
  customerId: number | null;
  customer: LeadCustomerRef | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  customerCompany: string | null;
  source: LeadSource | null;
  priority: LeadPriority;
  status: LeadStatus;
  assignedTo: number | null;
  assignee: LeadAssignee | null;
  expectedValue: number;
  expectedCloseDate: string | null;
  lastActivityAt: string | null;
  nextFollowUpAt: string | null;
  openFollowUpCount: number;
  quotation: LeadQuotationRef | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FollowUp {
  id: number;
  leadId: number;
  followUpType: FollowUpType;
  status: FollowUpStatus;
  scheduledAt: string;
  completedAt: string | null;
  assignedTo: number | null;
  assignedToName: string | null;
  subject: string | null;
  notes: string | null;
  nextFollowUpDate: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Lead extends LeadSummary {
  notes: string | null;
  lostReason: string | null;
  convertedAt: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  followUps: FollowUp[];
}

export interface LeadListResponse {
  items: LeadSummary[];
  pagination: PaginationMeta;
}

export interface LeadListFilters {
  page: number;
  limit: number;
  search?: string;
  status?: 'all' | LeadStatus;
  source?: 'all' | LeadSource;
  priority?: 'all' | LeadPriority;
  assignedTo?: number | null;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface LeadStatusMetric {
  status: LeadStatus;
  leadCount: number;
  expectedValue: number;
}

export interface LeadMetrics {
  totalLeads: number;
  activeLeads: number;
  totalLeadValue: number;
  convertedLeads: number;
  staleLeads: number;
  conversionRate: number;
  byStatus: LeadStatusMetric[];
}

export interface LeadPipelineStage {
  status: LeadStatus;
  leads: LeadSummary[];
  leadCount: number;
  expectedValue: number;
}

export interface LeadOptions {
  statuses: LeadStatus[];
  sources: LeadSource[];
  priorities: LeadPriority[];
  followUpTypes: FollowUpType[];
  followUpStatuses: FollowUpStatus[];
  assignees: LeadAssignee[];
  customers: CustomerOption[];
}

export interface SaveLeadRequest {
  customerId?: number | null;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  customerCompany?: string | null;
  source?: LeadSource | null;
  priority: LeadPriority;
  status: LeadStatus;
  assignedTo?: number | null;
  expectedValue: number;
  expectedCloseDate?: string | null;
  notes?: string | null;
  lostReason?: string | null;
  isActive: boolean;
}

export type UpdateLeadRequest = Partial<SaveLeadRequest>;

export interface SaveFollowUpRequest {
  followUpType: FollowUpType;
  status: FollowUpStatus;
  scheduledAt: string;
  completedAt?: string | null;
  assignedTo?: number | null;
  subject?: string | null;
  notes?: string | null;
  nextFollowUpDate?: string | null;
}

export interface ConvertLeadToQuotationRequest {
  quotationDate?: string | null;
  validUntil?: string | null;
  paymentTermId?: number | null;
  assignedTo?: number | null;
  notes?: string | null;
  termsAndConditions?: string | null;
}

export interface ConvertedQuotationRef {
  id: number;
  quotationNumber: string;
  status: string;
  totalAmount: number;
}

export interface ConvertLeadToQuotationResponse {
  created: boolean;
  lead: Lead;
  quotation: ConvertedQuotationRef;
}
