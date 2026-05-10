import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, UntypedFormBuilder, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import { CategoryOption } from '../../../categories/models/category.model';
import { CategoryService } from '../../../categories/services/category.service';
import { ProductSummary } from '../../../products/models/product.model';
import { ProductService } from '../../../products/services/product.service';
import {
  InventoryItem,
  InventoryListFilters,
  InventoryListResponse,
  InventoryMetrics,
  InventoryMovement,
  InventoryMovementListResponse,
  InventoryMovementType,
  InventoryStockStatus,
} from '../../models/inventory.model';
import { InventoryService } from '../../services/inventory.service';
import {
  buildStockAdjustmentPayload,
  formatCurrency,
  formatDateShort,
  formatQuantity,
  movementDirection,
  movementTypeLabel,
  readHttpError,
  stockStatusLabel,
  stockStatusTone,
} from '../../utils/inventory.utils';

type StockStatusFilter = InventoryStockStatus | 'all';
type MovementTypeFilter = InventoryMovementType | 'all';

interface AdjustmentProductOption {
  id: number;
  sku: string;
  name: string;
  unit: string;
  quantityAvailable: number;
}

@Component({
  selector: 'app-inventory-overview',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './inventory-overview.component.html',
  styleUrl: './inventory-overview.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventoryOverviewComponent implements OnInit {
  private readonly fb = inject(UntypedFormBuilder);
  private readonly inventoryService = inject(InventoryService);
  private readonly categoryService = inject(CategoryService);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);

  readonly items = signal<ReadonlyArray<InventoryItem>>([]);
  readonly productOptions = signal<ReadonlyArray<InventoryItem>>([]);
  readonly productChoices = signal<ReadonlyArray<ProductSummary>>([]);
  readonly movements = signal<ReadonlyArray<InventoryMovement>>([]);
  readonly categories = signal<ReadonlyArray<CategoryOption>>([]);
  readonly metrics = signal<InventoryMetrics | null>(null);
  readonly selectedItem = signal<InventoryItem | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isAdjustmentOpen = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly adjustmentError = signal<string | null>(null);

  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly categoryId = signal<number | null>(null);
  readonly stockStatus = signal<StockStatusFilter>('all');
  readonly sortBy = signal('updatedAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');

  readonly movementPage = signal(1);
  readonly movementLimit = signal(8);
  readonly movementTotalItems = signal(0);
  readonly movementTotalPages = signal(1);
  readonly movementType = signal<MovementTypeFilter>('all');

  readonly pageStart = computed(() => this.totalItems() === 0 ? 0 : (this.page() - 1) * this.limit() + 1);
  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));
  readonly adjustmentProducts = computed<AdjustmentProductOption[]>(() => {
    const options = new Map<number, AdjustmentProductOption>();

    for (const product of this.productChoices()) {
      options.set(product.id, {
        id: product.id,
        sku: product.sku,
        name: product.name,
        unit: product.unit,
        quantityAvailable: product.stock.quantityAvailable,
      });
    }

    for (const item of [...this.items(), ...this.productOptions()]) {
      if (!options.has(item.productId)) {
        options.set(item.productId, {
          id: item.productId,
          sku: item.sku,
          name: item.name,
          unit: item.unit,
          quantityAvailable: item.quantityAvailable,
        });
      }
    }

    return Array.from(options.values()).sort((a, b) => a.name.localeCompare(b.name));
  });

  readonly movementPageStart = computed(() => this.movementTotalItems() === 0 ? 0 : (this.movementPage() - 1) * this.movementLimit() + 1);
  readonly movementPageEnd = computed(() => Math.min(this.movementPage() * this.movementLimit(), this.movementTotalItems()));

  readonly adjustmentForm = this.fb.group({
    productId: [0, [Validators.required, Validators.min(1)]],
    direction: ['in', [Validators.required]],
    quantity: [0, [Validators.required, Validators.min(0.001)]],
    movementDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
    remarks: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(4000)]],
  });

  readonly stockOptions: ReadonlyArray<{ value: StockStatusFilter; label: string }> = [
    { value: 'all', label: 'All stock' },
    { value: 'in_stock', label: 'Healthy' },
    { value: 'low_stock', label: 'Low stock' },
    { value: 'out_of_stock', label: 'Out of stock' },
  ];

  readonly movementOptions: ReadonlyArray<{ value: MovementTypeFilter; label: string }> = [
    { value: 'all', label: 'All movements' },
    { value: 'inward', label: 'Inward' },
    { value: 'outward', label: 'Outward' },
    { value: 'adjustment_in', label: 'Adjustment In' },
    { value: 'adjustment_out', label: 'Adjustment Out' },
    { value: 'return_in', label: 'Return In' },
    { value: 'return_out', label: 'Return Out' },
    { value: 'opening', label: 'Opening' },
  ];

  private readonly adjustmentFieldLabels = {
    productId: 'Product',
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
      metrics: this.inventoryService.getMetrics(),
      items: this.inventoryService.listInventory(this.currentFilters()),
      productOptions: this.inventoryService.listInventory({
        page: 1,
        limit: 100,
        isActive: true,
        stockStatus: 'all',
        sortBy: 'name',
        sortOrder: 'asc',
      }),
      products: this.productService.listProducts({
        page: 1,
        limit: 100,
        isActive: true,
        stockStatus: 'all',
        sortBy: 'name',
        sortOrder: 'asc',
      }),
      movements: this.inventoryService.listMovements(this.currentMovementFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categories, metrics, items, productOptions, products, movements }) => {
          this.categories.set(categories);
          this.metrics.set(metrics);
          this.productOptions.set(productOptions.items);
          this.productChoices.set(products.items);
          this.applyInventoryList(items);
          this.applyMovementList(movements);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadInventory(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.inventoryService
      .listInventory(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyInventoryList(result);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadMovements(): void {
    this.inventoryService
      .listMovements(this.currentMovementFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => this.applyMovementList(result),
        error: (error: HttpErrorResponse) => this.errorMessage.set(readHttpError(error)),
      });
  }

  applySearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(1);
    this.loadInventory();
  }

  applyCategory(value: string): void {
    this.categoryId.set(Number(value) || null);
    this.page.set(1);
    this.loadInventory();
  }

  applyStockStatus(value: string): void {
    this.stockStatus.set(this.stockOptions.some((option) => option.value === value) ? value as StockStatusFilter : 'all');
    this.page.set(1);
    this.loadInventory();
  }

  applyMovementType(value: string): void {
    this.movementType.set(this.movementOptions.some((option) => option.value === value) ? value as MovementTypeFilter : 'all');
    this.movementPage.set(1);
    this.loadMovements();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadInventory();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadInventory();
  }

  goToMovementPage(page: number): void {
    if (page < 1 || page > this.movementTotalPages() || page === this.movementPage()) return;
    this.movementPage.set(page);
    this.loadMovements();
  }

  openAdjustment(item?: InventoryItem, event?: Event): void {
    event?.stopPropagation();
    if (this.productChoices().length === 0) this.loadProductChoices();
    this.selectedItem.set(item || null);
    this.adjustmentError.set(null);
    this.adjustmentForm.reset({
      productId: item?.productId || 0,
      direction: 'in',
      quantity: 0,
      movementDate: new Date().toISOString().slice(0, 10),
      remarks: '',
    });
    this.isAdjustmentOpen.set(true);
  }

  closeAdjustment(): void {
    this.isAdjustmentOpen.set(false);
    this.selectedItem.set(null);
    this.adjustmentError.set(null);
  }

  saveAdjustment(): void {
    this.adjustmentError.set(null);
    if (this.adjustmentForm.invalid) {
      this.adjustmentForm.markAllAsTouched();
      this.adjustmentError.set(formValidationMessage(this.adjustmentForm, this.adjustmentFieldLabels));
      return;
    }

    this.isSaving.set(true);
    this.inventoryService
      .adjustStock(buildStockAdjustmentPayload(this.adjustmentForm.getRawValue()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this.closeAdjustment();
          this.loadInitialData();
        },
        error: (error: HttpErrorResponse) => {
          this.adjustmentError.set(readHttpError(error));
          this.isSaving.set(false);
        },
      });
  }

  selectAdjustmentProduct(product: InventoryItem): void {
    this.selectedItem.set(product);
    this.adjustmentForm.patchValue({ productId: product.productId });
    this.adjustmentError.set(null);
  }

  selectAdjustmentProductById(value: string): void {
    const productId = Number(value || 0);
    const inventoryItem = [...this.items(), ...this.productOptions()].find((item) => item.productId === productId) || null;
    this.selectedItem.set(inventoryItem);
    this.adjustmentForm.patchValue({ productId });
    this.adjustmentError.set(null);
  }

  setAdjustmentDirection(direction: 'in' | 'out'): void {
    this.adjustmentForm.patchValue({ direction });
  }

  isAdjustmentProductSelected(productId: number): boolean {
    return Number(this.adjustmentForm.get('productId')?.value || 0) === productId;
  }

  isAdjustmentDirection(direction: 'in' | 'out'): boolean {
    return this.adjustmentForm.get('direction')?.value === direction;
  }

  isAdjustmentControlInvalid(controlName: string): boolean {
    const control = this.adjustmentForm.get(controlName);
    return Boolean(control && control.invalid && (control.dirty || control.touched));
  }

  categoryPercent(value: number): number {
    const total = this.metrics()?.inventoryValue ?? 0;
    if (total <= 0) return 0;
    return Math.max(4, Math.round((value / total) * 100));
  }

  formatMoney = formatCurrency;
  formatQty = formatQuantity;
  formatDate = formatDateShort;
  stockLabel = stockStatusLabel;
  stockTone = stockStatusTone;
  movementLabel = movementTypeLabel;
  movementDirection = movementDirection;

  private currentFilters(): InventoryListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      categoryId: this.categoryId() || undefined,
      stockStatus: this.stockStatus(),
      isActive: true,
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }

  private currentMovementFilters() {
    return {
      page: this.movementPage(),
      limit: this.movementLimit(),
      search: this.search() || undefined,
      movementType: this.movementType(),
      sortBy: 'createdAt',
      sortOrder: 'desc' as const,
    };
  }

  private applyInventoryList(result: InventoryListResponse): void {
    this.items.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private applyMovementList(result: InventoryMovementListResponse): void {
    this.movements.set(result.items);
    this.movementTotalItems.set(result.pagination.totalItems);
    this.movementTotalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private loadProductChoices(): void {
    this.productService
      .listProducts({
        page: 1,
        limit: 100,
        isActive: true,
        stockStatus: 'all',
        sortBy: 'name',
        sortOrder: 'asc',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => this.productChoices.set(result.items),
        error: () => undefined,
      });
  }
}
