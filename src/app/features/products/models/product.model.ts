export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ProductCategoryRef {
  id: number;
  name: string;
  code: string;
}

export interface TaxRate {
  id: number;
  name: string;
  rate: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
  isActive?: boolean;
}

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface ProductStock {
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  status: StockStatus;
}

export interface ProductSummary {
  id: number;
  sku: string;
  name: string;
  categoryId: number | null;
  category: ProductCategoryRef | null;
  taxRateId: number | null;
  taxRate: TaxRate | null;
  unit: string;
  hsnSacCode: string | null;
  sellingPrice: number;
  costPrice: number;
  reorderLevel: number;
  reorderQuantity: number;
  stock: ProductStock;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductStockMovement {
  movementDate: string;
  movementType: string;
  referenceType: string | null;
  referenceId: number | null;
  quantityIn: number;
  quantityOut: number;
  balanceAfter: number;
  remarks: string | null;
}

export interface Product extends ProductSummary {
  description: string | null;
  specifications: Record<string, unknown> | null;
  createdBy: number | null;
  updatedBy: number | null;
  stockMovements: ProductStockMovement[];
}

export interface ProductListResponse {
  items: ProductSummary[];
  pagination: PaginationMeta;
}

export interface ProductListFilters {
  page: number;
  limit: number;
  search?: string;
  categoryId?: number | null;
  taxRateId?: number | null;
  stockStatus?: 'all' | StockStatus;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ProductMetrics {
  totalSkus: number;
  activeProducts: number;
  lowStockItems: number;
  outOfStockItems: number;
  inventoryValue: number;
  totalStockOnHand: number;
}

export interface SaveProductRequest {
  sku: string;
  name: string;
  categoryId?: number | null;
  taxRateId?: number | null;
  description?: string | null;
  unit?: string | null;
  hsnSacCode?: string | null;
  sellingPrice: number;
  costPrice: number;
  reorderLevel: number;
  reorderQuantity: number;
  specifications?: Record<string, unknown> | null;
  isActive: boolean;
  openingStock?: number;
}

export type UpdateProductRequest = Partial<SaveProductRequest>;

export interface StockAdjustmentRequest {
  direction: 'in' | 'out';
  quantity: number;
  movementDate: string;
  remarks: string;
}
