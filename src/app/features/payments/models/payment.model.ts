export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'reversed';

export type PaymentMode =
  | 'cash'
  | 'cheque'
  | 'neft'
  | 'rtgs'
  | 'upi'
  | 'bank_transfer'
  | 'other';

export interface PaymentVendorRef {
  id: number;
  vendorCode: string;
  name: string;
  gstNumber: string | null;
}

export interface PaymentPurchaseOrderRef {
  id: number;
  poNumber: string;
  totalAmount: number;
  status: string;
}

export interface PaymentInwardRef {
  id: number;
  inwardNumber: string;
  totalAmount: number;
}

export interface Payment {
  id: number;
  paymentNumber: string;
  vendorId: number;
  purchaseOrderId: number | null;
  inwardId: number | null;
  paymentDate: string | null;
  paymentMode: PaymentMode;
  amount: number;
  bankName: string | null;
  chequeNumber: string | null;
  transactionReference: string | null;
  status: PaymentStatus;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
  updatedBy: number | null;
  vendor: PaymentVendorRef | null;
  purchaseOrder: PaymentPurchaseOrderRef | null;
  inward: PaymentInwardRef | null;
}

export interface PaymentListResponse {
  items: Payment[];
  pagination: PaginationMeta;
}

export interface PaymentListFilters {
  page: number;
  limit: number;
  search?: string;
  vendorId?: number;
  purchaseOrderId?: number;
  inwardId?: number;
  paymentMode?: PaymentMode;
  status?: PaymentStatus | 'all';
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface VendorPayable {
  scope: 'vendor' | 'purchase_order' | 'inward';
  vendorId: number;
  purchaseOrderId: number | null;
  inwardId: number | null;
  totalPayable: number;
  totalPaid: number;
  outstandingAmount: number;
}

export interface PayableInward {
  id: number;
  inwardNumber: string;
  purchaseOrderId: number | null;
  purchaseOrderNumber: string | null;
  vendorId: number;
  inwardDate: string | null;
  vendorInvoiceNumber: string | null;
  totalAmount: number;
  totalPaid: number;
  outstandingAmount: number;
}

export interface PaymentResponse {
  payment: Payment;
  payable: VendorPayable;
}

export interface CreatePaymentRequest {
  vendorId: number;
  purchaseOrderId?: number | null;
  inwardId?: number | null;
  paymentDate: string;
  paymentMode: PaymentMode;
  amount: number;
  bankName?: string | null;
  chequeNumber?: string | null;
  transactionReference?: string | null;
  notes?: string | null;
}
