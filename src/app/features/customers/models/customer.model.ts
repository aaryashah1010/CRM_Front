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

export interface AssignedUser {
  id: number;
  fullName: string;
}

export interface CustomerSummary {
  id: number;
  customerCode: string;
  name: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  gstNumber: string | null;
  panNumber: string | null;
  creditLimit: number;
  outstandingAmount: number;
  totalSales: number;
  totalReceipts: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  paymentTerm: PaymentTerm | null;
  assignedTo: AssignedUser | null;
}

export interface CustomerAddress {
  id?: number;
  customerId?: number;
  addressType: 'billing' | 'shipping';
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerLedgerEntry {
  transactionDate: string | null;
  transactionType: 'invoice' | 'receipt';
  referenceNumber: string;
  status: string;
  debit: number;
  credit: number;
  balance: number;
}

export interface CustomerLedgerLine {
  referenceType: 'invoice' | 'receipt';
  referenceId: number;
  referenceNumber: string;
  transactionDate: string | null;
  status: string;
  notes: string | null;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface CustomerLedger {
  customer: CustomerSummary;
  openingBalance: number;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  entries: CustomerLedgerLine[];
}

export interface Customer extends CustomerSummary {
  website: string | null;
  notes: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  addresses: CustomerAddress[];
  ledger: CustomerLedgerEntry[];
}

export interface CustomerListResponse {
  items: CustomerSummary[];
  pagination: PaginationMeta;
}

export interface CustomerListFilters {
  page: number;
  limit: number;
  search?: string;
  gstStatus?: 'all' | 'registered' | 'unregistered';
  isActive?: boolean;
  minCreditLimit?: number;
  maxCreditLimit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ReceivablesAging {
  currentAmount: number;
  days31To60: number;
  days61To90: number;
  days90Plus: number;
}

export interface CustomerMetrics {
  totalCustomers: number;
  activeCustomers: number;
  totalCreditLimit: number;
  totalOutstanding: number;
  overLimitCustomers: number;
  aging: ReceivablesAging;
}

export interface SaveCustomerRequest {
  customerCode: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  website?: string | null;
  gstNumber?: string | null;
  panNumber?: string | null;
  paymentTermId?: number | null;
  creditLimit: number;
  assignedTo?: number | null;
  notes?: string | null;
  isActive: boolean;
  addresses?: CustomerAddress[];
}

export type UpdateCustomerRequest = Partial<SaveCustomerRequest>;
