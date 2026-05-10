export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type InventoryStockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';
export type InventoryMovementType =
  | 'inward'
  | 'outward'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'return_in'
  | 'return_out'
  | 'opening';

export interface InventoryCategory {
  id: number;
  name: string;
  code: string;
}

export interface InventoryItem {
  productId: number;
  sku: string;
  name: string;
  categoryId: number | null;
  category: InventoryCategory | null;
  unit: string;
  sellingPrice: number;
  costPrice: number;
  reorderLevel: number;
  reorderQuantity: number;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  stockValue: number;
  status: InventoryStockStatus;
  isActive: boolean;
  stockUpdatedAt: string | null;
  lastMovementDate: string | null;
}

export interface InventoryListResponse {
  items: InventoryItem[];
  pagination: PaginationMeta;
}

export interface InventoryListFilters {
  page: number;
  limit: number;
  search?: string;
  categoryId?: number | null;
  stockStatus?: InventoryStockStatus | 'all';
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface InventoryCategoryBreakdown {
  id: number | null;
  name: string;
  code: string;
  productCount: number;
  quantityOnHand: number;
  quantityAvailable: number;
  stockValue: number;
}

export interface InventoryMetrics {
  totalSkus: number;
  activeProducts: number;
  totalStockOnHand: number;
  totalStockReserved: number;
  totalStockAvailable: number;
  inventoryValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  movementsToday: number;
  categoryBreakdown: InventoryCategoryBreakdown[];
}

export interface InventoryMovementProduct {
  id: number;
  sku: string;
  name: string;
  unit: string;
  category: InventoryCategory | null;
}

export interface InventoryMovement {
  id: number;
  productId: number;
  product: InventoryMovementProduct;
  movementType: InventoryMovementType;
  referenceType: string | null;
  referenceId: number | null;
  quantityIn: number;
  quantityOut: number;
  balanceAfter: number;
  movementDate: string | null;
  remarks: string | null;
  createdAt: string;
  createdBy: {
    id: number;
    fullName: string | null;
  } | null;
}

export interface InventoryMovementListResponse {
  items: InventoryMovement[];
  pagination: PaginationMeta;
}

export interface InventoryMovementFilters {
  page: number;
  limit: number;
  search?: string;
  productId?: number;
  movementType?: InventoryMovementType | 'all';
  fromDate?: string;
  toDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StockAdjustmentRequest {
  productId: number;
  direction: 'in' | 'out';
  quantity: number;
  movementDate: string;
  remarks: string;
}
