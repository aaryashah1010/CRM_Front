import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import { CategoryOption } from '../../../categories/models/category.model';
import { CategoryService } from '../../../categories/services/category.service';
import {
  Product,
  ProductListFilters,
  ProductListResponse,
  ProductMetrics,
  ProductSummary,
  TaxRate,
} from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import {
  buildStockAdjustmentPayload,
  buildProductPayload,
  formatCurrency,
  formatQuantity,
  productInitials,
  readHttpError,
  stockStatusLabel,
  stringifySpecs,
} from '../../utils/product.utils';

type StatusFilter = 'all' | 'active' | 'inactive';
type ProductFormMode = 'create' | 'edit';

@Component({
  selector: 'app-product-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './product-management.component.html',
  styleUrl: './product-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);

  readonly products = signal<ReadonlyArray<ProductSummary>>([]);
  readonly categories = signal<ReadonlyArray<CategoryOption>>([]);
  readonly taxRates = signal<ReadonlyArray<TaxRate>>([]);
  readonly metrics = signal<ProductMetrics | null>(null);
  readonly selectedProduct = signal<Product | null>(null);
  readonly stockProduct = signal<ProductSummary | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<ProductFormMode>('create');
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly stockError = signal<string | null>(null);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly categoryId = signal<number | null>(null);
  readonly taxRateId = signal<number | null>(null);
  readonly stockStatus = signal<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all');
  readonly status = signal<StatusFilter>('all');

  readonly pageStart = computed(() => this.totalItems() === 0 ? 0 : (this.page() - 1) * this.limit() + 1);
  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly productForm = this.fb.nonNullable.group({
    sku: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(255)]],
    categoryId: [0],
    taxRateId: [0],
    description: [''],
    unit: ['PCS', [Validators.maxLength(50)]],
    hsnSacCode: [''],
    sellingPrice: [0, [Validators.min(0)]],
    costPrice: [0, [Validators.min(0)]],
    reorderLevel: [0, [Validators.min(0)]],
    reorderQuantity: [0, [Validators.min(0)]],
    specificationsText: [''],
    isActive: [true],
    openingStock: [0, [Validators.min(0)]],
  });

  readonly stockForm = this.fb.nonNullable.group({
    direction: ['in' as 'in' | 'out', [Validators.required]],
    quantity: [0, [Validators.required, Validators.min(0.001)]],
    movementDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
    remarks: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(4000)]],
  });

  private readonly fieldLabels = {
    sku: 'SKU',
    name: 'Product name',
    categoryId: 'Category',
    taxRateId: 'Tax slab',
    unit: 'Unit',
    hsnSacCode: 'HSN/SAC code',
    sellingPrice: 'Selling price',
    costPrice: 'Cost price',
    reorderLevel: 'Reorder level',
    reorderQuantity: 'Reorder quantity',
    specificationsText: 'Specifications JSON',
  };

  private readonly stockFieldLabels = {
    direction: 'Movement type',
    quantity: 'Quantity',
    movementDate: 'Movement date',
    remarks: 'Reason',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      categories: this.categoryService.getCategoryTree(),
      taxRates: this.productService.getTaxRates(),
      metrics: this.productService.getMetrics(),
      products: this.productService.listProducts(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, taxRates, metrics, products }) => {
          this.categories.set(categories);
          this.taxRates.set(taxRates);
          this.metrics.set(metrics);
          this.applyProductList(products);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.productService.listProducts(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyProductList(result);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  applySearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(1);
    this.loadProducts();
  }

  applyCategory(value: string): void {
    this.categoryId.set(Number(value) || null);
    this.page.set(1);
    this.loadProducts();
  }

  applyTaxRate(value: string): void {
    this.taxRateId.set(Number(value) || null);
    this.page.set(1);
    this.loadProducts();
  }

  applyStockStatus(value: string): void {
    this.stockStatus.set(value === 'in_stock' || value === 'low_stock' || value === 'out_of_stock' ? value : 'all');
    this.page.set(1);
    this.loadProducts();
  }

  applyStatus(value: string): void {
    this.status.set(value === 'active' || value === 'inactive' ? value : 'all');
    this.page.set(1);
    this.loadProducts();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadProducts();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadProducts();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedProduct.set(null);
    this.formError.set(null);
    this.productForm.reset({
      sku: '',
      name: '',
      categoryId: this.categories()[0]?.id || 0,
      taxRateId: this.taxRates()[0]?.id || 0,
      description: '',
      unit: 'PCS',
      hsnSacCode: '',
      sellingPrice: 0,
      costPrice: 0,
      reorderLevel: 0,
      reorderQuantity: 0,
      specificationsText: '',
      isActive: true,
      openingStock: 0,
    });
    this.isFormOpen.set(true);
  }

  openEditForm(product: ProductSummary, event?: Event): void {
    event?.stopPropagation();
    this.fetchProduct(product.id, (fullProduct) => {
      this.formMode.set('edit');
      this.selectedProduct.set(fullProduct);
      this.productForm.reset({
        sku: fullProduct.sku,
        name: fullProduct.name,
        categoryId: fullProduct.categoryId || 0,
        taxRateId: fullProduct.taxRateId || 0,
        description: fullProduct.description || '',
        unit: fullProduct.unit || 'PCS',
        hsnSacCode: fullProduct.hsnSacCode || '',
        sellingPrice: fullProduct.sellingPrice,
        costPrice: fullProduct.costPrice,
        reorderLevel: fullProduct.reorderLevel,
        reorderQuantity: fullProduct.reorderQuantity,
        specificationsText: stringifySpecs(fullProduct.specifications),
        isActive: fullProduct.isActive,
      });
      this.isFormOpen.set(true);
    });
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.selectedProduct.set(null);
    this.formError.set(null);
  }

  openStockForm(product: ProductSummary, event?: Event): void {
    event?.stopPropagation();
    this.stockProduct.set(product);
    this.stockError.set(null);
    this.stockForm.reset({
      direction: 'in',
      quantity: 0,
      movementDate: new Date().toISOString().slice(0, 10),
      remarks: '',
    });
  }

  closeStockForm(): void {
    this.stockProduct.set(null);
    this.stockError.set(null);
  }

  saveProduct(): void {
    this.formError.set(null);
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.productForm, this.fieldLabels));
      return;
    }

    let payload;
    try {
      payload = buildProductPayload(this.productForm.getRawValue());
    } catch (_err) {
      this.formError.set('Specifications must be valid JSON.');
      return;
    }

    this.isSaving.set(true);
    let request;
    if (this.formMode() === 'create') {
      request = this.productService.createProduct(payload);
    } else {
      const { openingStock: _ignored, ...updatePayload } = payload;
      request = this.productService.updateProduct(this.selectedProduct()!.id, updatePayload);
    }

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  toggleActive(product: ProductSummary, event?: Event): void {
    event?.stopPropagation();
    const request = product.isActive
      ? this.productService.deactivateProduct(product.id)
      : this.productService.activateProduct(product.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => this.errorMessage.set(readHttpError(error)),
    });
  }

  saveStockAdjustment(): void {
    this.stockError.set(null);
    if (this.stockForm.invalid) {
      this.stockForm.markAllAsTouched();
      this.stockError.set(formValidationMessage(this.stockForm, this.stockFieldLabels));
      return;
    }

    const product = this.stockProduct();
    if (!product) return;

    this.isSaving.set(true);
    this.productService.adjustStock(product.id, buildStockAdjustmentPayload(this.stockForm.getRawValue()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeStockForm();
          this.refreshMetrics();
          this.loadProducts();
        },
        error: (error: HttpErrorResponse) => {
          this.stockError.set(readHttpError(error));
          this.isSaving.set(false);
        },
      });
  }

  initials(product: ProductSummary): string {
    return productInitials(product.name, product.sku);
  }

  formatMoney(value: number): string {
    return formatCurrency(value);
  }

  formatStock(product: ProductSummary): string {
    return formatQuantity(product.stock.quantityAvailable, product.unit);
  }

  stockLabel(product: ProductSummary): string {
    return stockStatusLabel(product.stock.status);
  }

  private fetchProduct(productId: number, onSuccess: (product: Product) => void): void {
    if (this.isFetching()) return;
    this.isFetching.set(true);
    this.productService.getProduct(productId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.isFetching.set(false);
          onSuccess(product);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  private currentFilters(): ProductListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      categoryId: this.categoryId(),
      taxRateId: this.taxRateId(),
      stockStatus: this.stockStatus(),
      isActive: this.status() === 'all' ? undefined : this.status() === 'active',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
  }

  private applyProductList(result: ProductListResponse): void {
    this.products.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private refreshMetrics(): void {
    this.productService.getMetrics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (metrics) => this.metrics.set(metrics),
        error: () => undefined,
      });
  }

  private onSaveSuccess(): void {
    this.isSaving.set(false);
    this.closeForm();
    this.refreshMetrics();
    this.loadProducts();
  }
}
