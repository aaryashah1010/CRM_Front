export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type PurchaseOrderStatus =
  | 'draft'
  | 'sent'
  | 'partially_received'
  | 'received'
  | 'cancelled';

export interface PurchaseOrderVendor {
  id: number;
  vendorCode: string;
  name: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  gstNumber: string | null;
  city: string | null;
  state: string | null;
}

export interface PurchaseOrderPaymentTerm {
  id: number;
  name: string;
  days: number;
}

export interface PurchaseOrderAssignedTo {
  id: number;
  fullName: string;
}

export interface PurchaseOrderProductRef {
  id: number;
  sku: string;
  name: string;
}

export interface PurchaseOrderItem {
  id: number;
  purchaseOrderId: number;
  productId: number | null;
  productNameSnapshot: string;
  skuSnapshot: string | null;
  hsnSacCode: string | null;
  quantity: number;
  receivedQuantity: number;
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
  product: PurchaseOrderProductRef | null;
}

export interface PurchaseOrderSummary {
  id: number;
  poNumber: string;
  vendorId: number;
  orderDate: string | null;
  expectedDeliveryDate: string | null;
  status: PurchaseOrderStatus;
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
  vendor: PurchaseOrderVendor | null;
  paymentTerm: PurchaseOrderPaymentTerm | null;
  assignedTo: PurchaseOrderAssignedTo | null;
}

export interface PurchaseOrder extends PurchaseOrderSummary {
  deliveryAddress: string | null;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  roundOffAmount: number;
  notes: string | null;
  createdBy: number | null;
  updatedBy: number | null;
  items: PurchaseOrderItem[];
}

export interface PurchaseOrderListResponse {
  items: PurchaseOrderSummary[];
  pagination: PaginationMeta;
}

export interface PurchaseOrderListFilters {
  page: number;
  limit: number;
  search?: string;
  vendorId?: number;
  status?: PurchaseOrderStatus | 'all' | 'overdue';
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StatusBucket {
  count: number;
  amount: number;
}

export interface PurchaseOrderMetrics {
  totalOrders: number;
  totalValue: number;
  openValue: number;
  pendingDeliveries: number;
  overdueShipments: number;
  draftCount: number;
  ordersThisMonth: number;
  valueThisMonth: number;
  statusBreakdown: Partial<Record<PurchaseOrderStatus, StatusBucket>>;
}

export interface SavePurchaseOrderItemRequest {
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

export interface SavePurchaseOrderRequest {
  vendorId: number;
  orderDate: string;
  expectedDeliveryDate?: string | null;
  paymentTermId?: number | null;
  deliveryAddress?: string | null;
  notes?: string | null;
  assignedTo?: number | null;
  items: SavePurchaseOrderItemRequest[];
}

export type UpdatePurchaseOrderRequest = Partial<SavePurchaseOrderRequest>;

export interface ReceivePurchaseOrderItemRequest {
  purchaseOrderItemId: number;
  receiveQuantity: number;
}

export interface ReceivePurchaseOrderRequest {
  inwardDate: string;
  vendorInvoiceNumber?: string | null;
  vendorInvoiceDate?: string | null;
  notes?: string | null;
  items: ReceivePurchaseOrderItemRequest[];
}

export interface InwardRecordItem {
  id: number;
  inwardId: number;
  productId: number;
  productNameSnapshot: string;
  skuSnapshot: string | null;
  hsnSacCode: string | null;
  quantity: number;
  unit: string;
  unitPrice: number;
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
  product: PurchaseOrderProductRef | null;
}

export interface InwardRecord {
  id: number;
  inwardNumber: string;
  purchaseOrderId: number | null;
  purchaseOrderNumber: string | null;
  vendorId: number | null;
  vendor: { id: number; vendorCode: string; name: string } | null;
  inwardDate: string | null;
  vendorInvoiceNumber: string | null;
  vendorInvoiceDate: string | null;
  subtotalAmount: number;
  discountAmount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  totalAmount: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: InwardRecordItem[];
}

export interface ReceivePurchaseOrderStockMovement {
  id: number;
  productId: number;
  product: { id: number; sku: string; name: string; unit: string } | null;
  movementType: string;
  referenceType: string | null;
  referenceId: number | null;
  quantityIn: number;
  quantityOut: number;
  balanceAfter: number;
  movementDate: string | null;
  remarks: string | null;
  createdAt: string;
}

export interface ReceivePurchaseOrderResponse {
  inward: InwardRecord;
  purchaseOrder: PurchaseOrder;
  stockMovements: ReceivePurchaseOrderStockMovement[];
}
