export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type InvoiceStatus =
  | 'draft'
  | 'issued'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export type ReceiptPaymentMode =
  | 'cash'
  | 'cheque'
  | 'neft'
  | 'rtgs'
  | 'upi'
  | 'bank_transfer'
  | 'other';

export interface InvoiceCustomer {
  id: number;
  customerCode: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstNumber: string | null;
}

export interface InvoicePaymentTerm {
  id: number;
  name: string;
  days: number;
}

export interface InvoiceProductRef {
  id: number;
  sku: string;
  name: string;
}

export interface InvoiceItem {
  id: number;
  invoiceId: number;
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
  product: InvoiceProductRef | null;
}

export interface InvoiceSummary {
  id: number;
  invoiceNumber: string;
  salesOrderId: number | null;
  salesOrderNumber: string | null;
  customerId: number;
  invoiceDate: string | null;
  dueDate: string | null;
  status: InvoiceStatus;
  paymentTermId: number | null;
  subtotalAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  itemCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  customer: InvoiceCustomer | null;
  paymentTerm: InvoicePaymentTerm | null;
}

export interface Invoice extends InvoiceSummary {
  billingAddress: string | null;
  shippingAddress: string | null;
  customerGstSnapshot: string | null;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOffAmount: number;
  notes: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  items: InvoiceItem[];
}

export interface Receipt {
  id: number;
  receiptNumber: string;
  customerId: number;
  invoiceId: number | null;
  receiptDate: string | null;
  paymentMode: ReceiptPaymentMode;
  amount: number;
  bankName: string | null;
  chequeNumber: string | null;
  transactionReference: string | null;
  paymentDate: string | null;
  status: 'pending' | 'completed' | 'failed' | 'reversed';
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
  updatedBy: number | null;
  customer: Pick<InvoiceCustomer, 'id' | 'customerCode' | 'name'>;
  invoice: { id: number; invoiceNumber: string } | null;
}

export interface InvoiceListResponse {
  items: InvoiceSummary[];
  pagination: PaginationMeta;
}

export interface InvoiceListFilters {
  page: number;
  limit: number;
  search?: string;
  customerId?: number;
  status?: InvoiceStatus | 'all';
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface InvoiceStatusBucket {
  count: number;
  amount: number;
  outstanding: number;
}

export interface InvoiceMetrics {
  totalInvoices: number;
  totalAmount: number;
  totalReceivables: number;
  overdueAmount: number;
  paidMtd: number;
  draftCount: number;
  statusBreakdown: Partial<Record<InvoiceStatus, InvoiceStatusBucket>>;
}

export interface SaveInvoiceItemRequest {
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

export interface SaveInvoiceRequest {
  salesOrderId?: number | null;
  customerId: number;
  invoiceDate: string;
  dueDate: string;
  paymentTermId?: number | null;
  billingAddress?: string | null;
  shippingAddress?: string | null;
  customerGstSnapshot?: string | null;
  notes?: string | null;
  items: SaveInvoiceItemRequest[];
}

export type UpdateInvoiceRequest = Partial<SaveInvoiceRequest>;

export interface RecordReceiptRequest {
  receiptDate: string;
  paymentMode: ReceiptPaymentMode;
  amount: number;
  bankName?: string | null;
  chequeNumber?: string | null;
  transactionReference?: string | null;
  paymentDate?: string | null;
  notes?: string | null;
}

export interface RecordReceiptResponse {
  receipt: Receipt;
  invoice: Invoice;
}
