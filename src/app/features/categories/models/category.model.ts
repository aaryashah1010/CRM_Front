export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CategoryParent {
  id: number;
  name: string;
  code: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  code: string;
  parentId: number | null;
  parent: CategoryParent | null;
  description: string | null;
  productCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: number | null;
  updatedBy: number | null;
}

export interface CategoryOption {
  id: number;
  name: string;
  code: string;
  parentId: number | null;
  isActive: boolean;
}

export interface CategoryListResponse {
  items: ProductCategory[];
  pagination: PaginationMeta;
}

export interface CategoryListFilters {
  page: number;
  limit: number;
  search?: string;
  parentId?: number | null;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CategoryMetrics {
  totalCategories: number;
  activeCategories: number;
  categoriesWithProducts: number;
  uncategorizedProducts: number;
}

export interface SaveCategoryRequest {
  name: string;
  code: string;
  parentId?: number | null;
  description?: string | null;
  isActive: boolean;
}

export type UpdateCategoryRequest = Partial<SaveCategoryRequest>;
