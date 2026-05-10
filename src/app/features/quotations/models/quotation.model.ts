export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type QuotationStatus =
  | 'draft'
  | 'sent'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'converted';

export interface QuotationCustomer {
  id: number;
  customerCode: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstNumber: string | null;
}

export interface QuotationPaymentTerm {
  id: number;
  name: string;
  days: number;
}

export interface QuotationAssignedTo {
  id: number;
  fullName: string;
}

export interface QuotationConvertedSalesOrder {
  id: number;
  orderNumber: string | null;
}

export interface QuotationProductRef {
  id: number;
  sku: string;
  name: string;
}

export interface QuotationItem {
  id: number;
  quotationId: number;
  productId: number | null;
  productNameSnapshot: string;
  skuSnapshot: string | null;
  hsnSacCode: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  discountAmount: number;
  taxableAmount: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  taxRate: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  lineTotal: number;
  sortOrder: number;
  product: QuotationProductRef | null;
}

export interface QuotationSummary {
  id: number;
  quotationNumber: string;
  customerId: number;
  leadId: number | null;
  quotationDate: string | null;
  validUntil: string | null;
  status: QuotationStatus;
  paymentTermId: number | null;
  subtotalAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
  itemCount: number;
  isActive: boolean;
  approvedAt: string | null;
  convertedAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer: QuotationCustomer | null;
  paymentTerm: QuotationPaymentTerm | null;
  assignedTo: QuotationAssignedTo | null;
  convertedSalesOrder: QuotationConvertedSalesOrder | null;
}

export interface Quotation extends QuotationSummary {
  billingAddress: string | null;
  shippingAddress: string | null;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOffAmount: number;
  notes: string | null;
  termsAndConditions: string | null;
  approvedBy: number | null;
  createdBy: number | null;
  updatedBy: number | null;
  items: QuotationItem[];
}

export interface QuotationListResponse {
  items: QuotationSummary[];
  pagination: PaginationMeta;
}

export interface QuotationListFilters {
  page: number;
  limit: number;
  search?: string;
  customerId?: number;
  status?: QuotationStatus | 'all';
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StatusBucket {
  count: number;
  amount: number;
}

export interface RecentQuotation {
  id: number;
  quotationNumber: string;
  status: QuotationStatus;
  customerName: string | null;
  convertedOrderNumber: string | null;
  updatedAt: string;
  convertedAt: string | null;
}

export interface QuotationMetrics {
  totalQuotations: number;
  totalValue: number;
  pendingCount: number;
  pendingValue: number;
  wonCount: number;
  thisMonthCount: number;
  conversionRate: number;
  statusBreakdown: Partial<Record<QuotationStatus, StatusBucket>>;
  recent: RecentQuotation[];
}

export interface SaveQuotationItemRequest {
  productId?: number | null;
  productNameSnapshot: string;
  skuSnapshot?: string | null;
  hsnSacCode?: string | null;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discountPercent?: number;
  cgstRate?: number;
  sgstRate?: number;
  igstRate?: number;
  sortOrder?: number;
}

export interface SaveQuotationRequest {
  customerId: number;
  leadId?: number | null;
  quotationDate: string;
  validUntil: string;
  paymentTermId?: number | null;
  billingAddress?: string | null;
  shippingAddress?: string | null;
  notes?: string | null;
  termsAndConditions?: string | null;
  assignedTo?: number | null;
  items: SaveQuotationItemRequest[];
}

export type UpdateQuotationRequest = Partial<SaveQuotationRequest>;

export interface ConvertToSalesOrderRequest {
  orderDate?: string | null;
  expectedDeliveryDate?: string | null;
}

export interface ConvertToSalesOrderResponse {
  quotation: Quotation;
  salesOrder: { id: number; orderNumber: string | null };
}
