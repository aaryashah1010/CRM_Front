export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type SalesOrderStatus =
  | 'draft'
  | 'confirmed'
  | 'partially_dispatched'
  | 'dispatched'
  | 'cancelled';

export interface SalesOrderCustomer {
  id: number;
  customerCode: string;
  name: string;
  email: string | null;
  phone: string | null;
  gstNumber: string | null;
}

export interface SalesOrderPaymentTerm {
  id: number;
  name: string;
  days: number;
}

export interface SalesOrderAssignedTo {
  id: number;
  fullName: string;
}

export interface SalesOrderQuotationRef {
  id: number;
  quotationNumber: string;
}

export interface SalesOrderProductRef {
  id: number;
  sku: string;
  name: string;
}

export interface SalesOrderItem {
  id: number;
  orderId: number;
  productId: number | null;
  productNameSnapshot: string;
  skuSnapshot: string | null;
  hsnSacCode: string | null;
  quantity: number;
  dispatchedQuantity: number;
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
  product: SalesOrderProductRef | null;
}

export interface SalesOrderSummary {
  id: number;
  orderNumber: string;
  quotationId: number | null;
  customerId: number;
  orderDate: string | null;
  expectedDeliveryDate: string | null;
  status: SalesOrderStatus;
  paymentTermId: number | null;
  subtotalAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
  itemCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  customer: SalesOrderCustomer | null;
  paymentTerm: SalesOrderPaymentTerm | null;
  assignedTo: SalesOrderAssignedTo | null;
}

export interface SalesOrder extends SalesOrderSummary {
  billingAddress: string | null;
  shippingAddress: string | null;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOffAmount: number;
  notes: string | null;
  quotation: SalesOrderQuotationRef | null;
  createdBy: number | null;
  updatedBy: number | null;
  items: SalesOrderItem[];
}

export interface SalesOrderListResponse {
  items: SalesOrderSummary[];
  pagination: PaginationMeta;
}

export interface SalesOrderListFilters {
  page: number;
  limit: number;
  search?: string;
  customerId?: number;
  status?: SalesOrderStatus | 'all';
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StatusBucket {
  count: number;
  amount: number;
}

export interface SalesOrderMetrics {
  totalOrders: number;
  totalValue: number;
  openValue: number;
  ordersThisMonth: number;
  valueThisMonth: number;
  statusBreakdown: Partial<Record<SalesOrderStatus, StatusBucket>>;
}

export interface SaveSalesOrderItemRequest {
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

export interface SaveSalesOrderRequest {
  customerId: number;
  quotationId?: number | null;
  orderDate: string;
  expectedDeliveryDate?: string | null;
  paymentTermId?: number | null;
  billingAddress?: string | null;
  shippingAddress?: string | null;
  notes?: string | null;
  assignedTo?: number | null;
  items: SaveSalesOrderItemRequest[];
}

export type UpdateSalesOrderRequest = Partial<SaveSalesOrderRequest>;

export interface SalesOrderInvoiceRef {
  id: number;
  invoiceNumber: string;
  status: string;
}

export interface ConvertSalesOrderToInvoiceResponse {
  created: boolean;
  salesOrder: SalesOrder;
  invoice: SalesOrderInvoiceRef;
}
