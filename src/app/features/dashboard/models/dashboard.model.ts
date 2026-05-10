export interface DashboardSummary {
  windowDays: number;
  totalSalesAmount: number;
  totalSalesCount: number;
  totalPurchaseAmount: number;
  totalPurchaseCount: number;
  outstandingReceivables: number;
  overdueInvoiceCount: number;
  outstandingPayables: number;
  leadsReceived: number;
  quotationsSent: number;
  salesOrdersCount: number;
  pendingPurchaseOrders: number;
  totalCustomers: number;
  totalVendors: number;
  totalProducts: number;
  lowStockCount: number;
}

export interface TopCustomer {
  id: number;
  customerCode: string;
  name: string;
  totalRevenue: number;
  outstandingAmount: number;
  invoiceCount: number;
}

export interface LowStockProduct {
  id: number;
  sku: string;
  name: string;
  unit: string;
  reorderLevel: number;
  reorderQuantity: number;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
}

export interface ActivityActor {
  id: number;
  fullName: string;
  username: string;
}

export interface ActivityEntry {
  id: number;
  entityType: string;
  entityId: number | null;
  action: string;
  createdAt: string;
  actor: ActivityActor | null;
}

export interface SalesTrendPoint {
  date: string;
  amount: number;
  invoiceCount: number;
}

export interface SalesTrend {
  windowDays: number;
  points: SalesTrendPoint[];
}

export interface BestSellingProduct {
  id: number;
  sku: string;
  name: string;
  unit: string;
  quantitySold: number;
  totalRevenue: number;
  invoiceCount: number;
}

export interface MonthlySalesPoint {
  monthStart: string;
  year: number;
  month: number;
  label: string;
  amount: number;
  invoiceCount: number;
}

export interface MonthlySales {
  months: number;
  peakAmount: number;
  points: MonthlySalesPoint[];
}

export interface DashboardTrendPoint {
  monthStart: string;
  year: number;
  month: number;
  label: string;
  amount: number;
  count: number;
}

export interface DashboardStatusCounts {
  [status: string]: number;
}

export interface DashboardSales {
  totalSalesAmount: number;
  paidSalesAmount: number;
  outstandingSalesAmount: number;
  invoiceCount: number;
  monthlySalesTrend: DashboardTrendPoint[];
  salesOrderCounts: DashboardStatusCounts;
}

export interface DashboardPurchases {
  totalPurchaseAmount: number;
  paidPurchaseAmount: number;
  outstandingPurchaseAmount: number;
  inwardCount: number;
  monthlyPurchaseTrend: DashboardTrendPoint[];
  purchaseOrderCounts: DashboardStatusCounts;
}

export interface DashboardOutstandingCustomer {
  id: number;
  customerCode: string;
  name: string;
  outstandingAmount: number;
}

export interface DashboardReceivables {
  totalReceivable: number;
  overdueReceivable: number;
  dueSoonReceivable: number;
  topOutstandingCustomers: DashboardOutstandingCustomer[];
}

export interface DashboardOutstandingVendor {
  id: number;
  vendorCode: string;
  name: string;
  outstandingAmount: number;
}

export interface DashboardPayables {
  totalPayable: number;
  unpaidGrnAmount: number;
  topOutstandingVendors: DashboardOutstandingVendor[];
}

export interface DashboardStockMovement {
  id: number;
  productId: number;
  sku: string;
  productName: string;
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

export interface DashboardStockValueProduct {
  id: number;
  sku: string;
  name: string;
  unit: string;
  quantityOnHand: number;
  costPrice: number;
  stockValue: number;
}

export interface DashboardInventory {
  totalStockValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  recentStockMovements: DashboardStockMovement[];
  topStockValueProducts: DashboardStockValueProduct[];
}

export interface DashboardLeadStatus {
  status: string;
  count: number;
  value: number;
}

export interface DashboardLeads {
  activeLeads: number;
  convertedLeads: number;
  conversionRate: number;
  leadValueOpen: number;
  leadsByStatus: DashboardLeadStatus[];
}

export interface DashboardRecentActivity {
  type: string;
  referenceNumber: string;
  title: string;
  amount: number;
  status: string;
  occurredAt: string;
}

export interface DashboardAlert {
  type: string;
  severity: 'high' | 'medium' | 'low' | string;
  referenceNumber: string;
  message: string;
  amount: number;
  dueDate: string | null;
  createdAt: string;
}

export interface DashboardData {
  sales: DashboardSales;
  purchases: DashboardPurchases;
  receivables: DashboardReceivables;
  payables: DashboardPayables;
  inventory: DashboardInventory;
  leads: DashboardLeads;
  recentActivity: DashboardRecentActivity[];
  alerts: DashboardAlert[];
}
