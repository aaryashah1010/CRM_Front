export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaymentTerm {
  id: number;
  name: string;
  days: number;
  description: string | null;
  isActive?: boolean;
}

export interface VendorSummary {
  id: number;
  vendorCode: string;
  name: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  gstNumber: string | null;
  panNumber: string | null;
  city: string | null;
  state: string | null;
  totalProcurement: number;
  totalPaid: number;
  outstandingAmount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  paymentTerm: PaymentTerm | null;
}

export interface VendorLedgerEntry {
  transactionDate: string | null;
  transactionType: 'inward' | 'payment';
  referenceNumber: string;
  status: string;
  debit: number;
  credit: number;
}

export interface VendorLedgerLine {
  referenceType: 'inward' | 'payment';
  referenceId: number;
  referenceNumber: string;
  transactionDate: string | null;
  status: string;
  notes: string | null;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface VendorLedger {
  vendor: VendorSummary;
  openingBalance: number;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  entries: VendorLedgerLine[];
}

export interface Vendor extends VendorSummary {
  website: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  pincode: string | null;
  country: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankIfscCode: string | null;
  bankBranch: string | null;
  notes: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  ledger: VendorLedgerEntry[];
}

export interface VendorListResponse {
  items: VendorSummary[];
  pagination: PaginationMeta;
}

export interface VendorListFilters {
  page: number;
  limit: number;
  search?: string;
  gstStatus?: 'all' | 'registered' | 'unregistered';
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface TopVendor {
  id: number;
  name: string;
  vendorCode: string;
  totalProcurement: number;
}

export interface VendorMetrics {
  totalVendors: number;
  activeVendors: number;
  totalProcurement: number;
  totalPaid: number;
  outstandingAmount: number;
  topVendors: TopVendor[];
}

export interface SaveVendorRequest {
  vendorCode: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  website?: string | null;
  gstNumber?: string | null;
  panNumber?: string | null;
  paymentTermId?: number | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  country?: string | null;
  bankName?: string | null;
  bankAccountNumber?: string | null;
  bankIfscCode?: string | null;
  bankBranch?: string | null;
  notes?: string | null;
  isActive: boolean;
}

export type UpdateVendorRequest = Partial<SaveVendorRequest>;
