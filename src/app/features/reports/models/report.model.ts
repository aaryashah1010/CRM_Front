export interface ReportDateRange {
  fromDate: string;
  toDate: string;
}

export interface ReportFinancialTotals {
  totalRevenue: number;
  totalExpense: number;
  netProfit: number;
  grossProfitMargin: number;
  totalOutputTax: number;
  totalInputTax: number;
  invoiceCount: number;
  lastInvoiceDate: string | null;
}

export interface ReportQuarterlyPoint {
  quarterStart: string;
  year: number;
  quarter: number;
  label: string;
  revenue: number;
  expense: number;
  profit: number;
}

export interface ReportFinancialSummary {
  range: ReportDateRange;
  totals: ReportFinancialTotals;
  quarterly: {
    peakRevenue: number;
    peakExpense: number;
    points: ReportQuarterlyPoint[];
  };
}

export type ReportStockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ReportTopProduct {
  id: number;
  sku: string;
  name: string;
  unit: string;
  unitsSold: number;
  revenue: number;
  quantityAvailable: number;
  reorderLevel: number;
  stockStatus: ReportStockStatus;
}

export interface ReportTopProducts {
  range: ReportDateRange;
  limit: number;
  items: ReportTopProduct[];
}

export interface ReportSalesByCustomerItem {
  id: number;
  customerCode: string;
  name: string;
  unitsSold: number;
  revenue: number;
  invoiceCount: number;
  sharePercent: number;
}

export interface ReportSalesByCustomer {
  range: ReportDateRange;
  limit: number;
  totalRevenue: number;
  totalUnits: number;
  items: ReportSalesByCustomerItem[];
}

export interface ReportGstSummary {
  range: ReportDateRange;
  inputTaxCredit: number;
  outputLiability: number;
  netTaxPayable: number;
  inputTaxableAmount: number;
  outputTaxableAmount: number;
}

export interface ReportInventoryAnalytics {
  range: ReportDateRange;
  stockValuation: number;
  totalAssetValue: number;
  stockSharePercent: number;
  turnoverRate: number;
  turnoverTarget: number;
  totalProducts: number;
  lowStockItems: number;
  outOfStockItems: number;
  revenueInWindow: number;
  purchasesInWindow: number;
}

export interface ReportOverview {
  range: ReportDateRange;
  financial: ReportFinancialSummary;
  topProducts: ReportTopProducts;
  salesByCustomer: ReportSalesByCustomer;
  gst: ReportGstSummary;
  inventory: ReportInventoryAnalytics;
}

export interface ReportFilters {
  fromDate?: string;
  toDate?: string;
  topProductsLimit?: number;
  topCustomersLimit?: number;
}
