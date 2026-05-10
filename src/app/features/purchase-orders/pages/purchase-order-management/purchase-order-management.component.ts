import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, UntypedFormArray, UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import { ProductSummary } from '../../../products/models/product.model';
import { ProductService } from '../../../products/services/product.service';
import { PaymentTerm, Vendor, VendorSummary } from '../../../vendors/models/vendor.model';
import { VendorService } from '../../../vendors/services/vendor.service';
import {
  PurchaseOrder,
  PurchaseOrderItem,
  PurchaseOrderListFilters,
  PurchaseOrderListResponse,
  PurchaseOrderMetrics,
  PurchaseOrderStatus,
  PurchaseOrderSummary,
  ReceivePurchaseOrderRequest,
} from '../../models/purchase-order.model';
import { PurchaseOrderService } from '../../services/purchase-order.service';
import {
  PurchaseOrderDisplayStatus,
  PurchaseOrderFormValue,
  PurchaseOrderItemFormValue,
  buildPurchaseOrderPayload,
  calculateLineTotals,
  formatCurrency,
  formatDateShort,
  formatVendorAddress,
  readHttpError,
  statusLabel,
  statusTone,
  toDateInputValue,
  vendorInitials,
} from '../../utils/purchase-order.utils';

type StatusFilterValue = PurchaseOrderStatus | 'all' | 'overdue';
type PurchaseOrderFormMode = 'create' | 'edit';

const round3 = (value: number): number => Math.round(Number(value || 0) * 1000) / 1000;

@Component({
  selector: 'app-purchase-order-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './purchase-order-management.component.html',
  styleUrl: './purchase-order-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PurchaseOrderManagementComponent implements OnInit {
  private readonly fb = inject(UntypedFormBuilder);
  private readonly purchaseOrderService = inject(PurchaseOrderService);
  private readonly vendorService = inject(VendorService);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);

  readonly purchaseOrders = signal<ReadonlyArray<PurchaseOrderSummary>>([]);
  readonly vendors = signal<ReadonlyArray<VendorSummary>>([]);
  readonly products = signal<ReadonlyArray<ProductSummary>>([]);
  readonly paymentTerms = signal<ReadonlyArray<PaymentTerm>>([]);
  readonly metrics = signal<PurchaseOrderMetrics | null>(null);
  readonly selectedPurchaseOrder = signal<PurchaseOrder | null>(null);
  readonly receivingOrder = signal<PurchaseOrder | null>(null);
  readonly receiveLines = signal<ReadonlyArray<{ purchaseOrderItemId: number; productNameSnapshot: string; skuSnapshot: string | null; unit: string; ordered: number; received: number; pending: number; receiveQuantity: number }>>([]);
  readonly receiveDate = signal<string>(new Date().toISOString().slice(0, 10));
  readonly receiveInvoiceNumber = signal<string>('');
  readonly receiveInvoiceDate = signal<string>('');
  readonly receiveNotes = signal<string>('');
  readonly receiveError = signal<string | null>(null);
  readonly isReceiveOpen = signal(false);
  readonly isReceiving = signal(false);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly isFormOpen = signal(false);
  readonly isDetailOpen = signal(false);
  readonly formMode = signal<PurchaseOrderFormMode>('create');
  readonly actionOrderId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);

  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly status = signal<StatusFilterValue>('all');
  readonly fromDate = signal<string | null>(null);
  readonly toDate = signal<string | null>(null);
  readonly sortBy = signal('createdAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');

  readonly pageStart = computed(() => this.totalItems() === 0 ? 0 : (this.page() - 1) * this.limit() + 1);
  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly statusOptions: ReadonlyArray<{ value: StatusFilterValue; label: string }> = [
    { value: 'all', label: 'All statuses' },
    { value: 'draft', label: 'Draft' },
    { value: 'sent', label: 'Sent' },
    { value: 'partially_received', label: 'Partially Received' },
    { value: 'received', label: 'Received' },
    { value: 'overdue', label: 'Overdue Delivery' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  readonly purchaseOrderForm = this.fb.group({
    vendorId: [0, [Validators.required, Validators.min(1)]],
    orderDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
    expectedDeliveryDate: [''],
    paymentTermId: [0],
    deliveryAddress: [''],
    notes: [''],
    assignedTo: [0],
    items: this.fb.array([]),
  });

  private readonly fieldLabels = {
    vendorId: 'Vendor',
    orderDate: 'Order date',
    expectedDeliveryDate: 'Expected delivery date',
    paymentTermId: 'Payment term',
    deliveryAddress: 'Delivery address',
    notes: 'Notes',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  get lineItems(): UntypedFormArray {
    return this.purchaseOrderForm.get('items') as UntypedFormArray;
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      metrics: this.purchaseOrderService.getMetrics(),
      purchaseOrders: this.purchaseOrderService.listPurchaseOrders(this.currentFilters()),
      vendors: this.vendorService.listVendors({
        page: 1,
        limit: 100,
        isActive: true,
        sortBy: 'name',
        sortOrder: 'asc',
      }),
      products: this.productService.listProducts({
        page: 1,
        limit: 100,
        stockStatus: 'all',
        isActive: true,
        sortBy: 'name',
        sortOrder: 'asc',
      }),
      paymentTerms: this.vendorService.getPaymentTerms(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ metrics, purchaseOrders, vendors, products, paymentTerms }) => {
          this.metrics.set(metrics);
          this.vendors.set(vendors.items);
          this.products.set(products.items);
          this.paymentTerms.set(paymentTerms);
          this.applyPurchaseOrderList(purchaseOrders);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadPurchaseOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.purchaseOrderService
      .listPurchaseOrders(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyPurchaseOrderList(result);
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
    this.loadPurchaseOrders();
  }

  applyStatusFilter(value: string): void {
    const next = this.statusOptions.some((option) => option.value === value)
      ? value as StatusFilterValue
      : 'all';
    this.status.set(next);
    this.page.set(1);
    this.loadPurchaseOrders();
  }

  applyFromDate(value: string): void {
    this.fromDate.set(value || null);
    this.page.set(1);
    this.loadPurchaseOrders();
  }

  applyToDate(value: string): void {
    this.toDate.set(value || null);
    this.page.set(1);
    this.loadPurchaseOrders();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadPurchaseOrders();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadPurchaseOrders();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedPurchaseOrder.set(null);
    this.formError.set(null);
    this.resetForm();
    this.addItem();
    this.isFormOpen.set(true);
  }

  openEditForm(order: PurchaseOrderSummary, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEdit(order) || this.isFetching()) return;

    this.isFetching.set(true);
    this.purchaseOrderService
      .getPurchaseOrder(order.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          this.isFetching.set(false);
          this.formMode.set('edit');
          this.selectedPurchaseOrder.set(detail);
          this.patchForm(detail);
          this.formError.set(null);
          this.isFormOpen.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.selectedPurchaseOrder.set(null);
    this.formError.set(null);
  }

  viewPurchaseOrder(purchaseOrderId: number): void {
    if (this.isFetching()) return;

    this.isFetching.set(true);
    this.errorMessage.set(null);
    this.purchaseOrderService
      .getPurchaseOrder(purchaseOrderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (purchaseOrder) => {
          this.selectedPurchaseOrder.set(purchaseOrder);
          this.isDetailOpen.set(true);
          this.isFetching.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isFetching.set(false);
        },
      });
  }

  closeDetail(): void {
    this.isDetailOpen.set(false);
    this.selectedPurchaseOrder.set(null);
  }

  savePurchaseOrder(): void {
    this.formError.set(null);

    const validationMessage = this.validationMessage();
    if (validationMessage) {
      this.purchaseOrderForm.markAllAsTouched();
      this.formError.set(validationMessage);
      return;
    }

    this.isSaving.set(true);
    const payload = buildPurchaseOrderPayload(this.purchaseOrderForm.getRawValue() as PurchaseOrderFormValue);
    const request = this.formMode() === 'create'
      ? this.purchaseOrderService.createPurchaseOrder(payload)
      : this.purchaseOrderService.updatePurchaseOrder(this.selectedPurchaseOrder()!.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  sendPurchaseOrder(order: PurchaseOrderSummary, event?: Event): void {
    event?.stopPropagation();
    if (!this.canSend(order) || this.actionOrderId() !== null) return;

    this.actionOrderId.set(order.id);
    this.purchaseOrderService
      .sendPurchaseOrder(order.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onActionSuccess(),
        error: (error: HttpErrorResponse) => {
          this.actionOrderId.set(null);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  cancelPurchaseOrder(order: PurchaseOrderSummary, event?: Event): void {
    event?.stopPropagation();
    if (!this.canCancel(order) || this.actionOrderId() !== null) return;
    if (!window.confirm(`Cancel purchase order ${order.poNumber}?`)) return;

    this.actionOrderId.set(order.id);
    this.purchaseOrderService
      .cancelPurchaseOrder(order.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onActionSuccess(),
        error: (error: HttpErrorResponse) => {
          this.actionOrderId.set(null);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  openReceiveGoods(order: PurchaseOrderSummary, event?: Event): void {
    event?.stopPropagation();
    if (!this.canReceive(order) || this.isFetching() || this.isReceiving()) return;

    this.isFetching.set(true);
    this.errorMessage.set(null);
    this.purchaseOrderService
      .getPurchaseOrder(order.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          this.isFetching.set(false);
          if (!this.canReceiveDetail(detail)) {
            this.errorMessage.set('This purchase order can no longer receive goods.');
            return;
          }
          this.receivingOrder.set(detail);
          this.receiveLines.set(this.buildReceiveLines(detail));
          this.receiveDate.set(new Date().toISOString().slice(0, 10));
          this.receiveInvoiceNumber.set('');
          this.receiveInvoiceDate.set('');
          this.receiveNotes.set('');
          this.receiveError.set(null);
          this.isReceiveOpen.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  closeReceiveGoods(): void {
    this.isReceiveOpen.set(false);
    this.receivingOrder.set(null);
    this.receiveLines.set([]);
    this.receiveError.set(null);
  }

  updateReceiveDate(value: string): void {
    this.receiveDate.set(value || '');
  }

  updateReceiveInvoiceNumber(value: string): void {
    this.receiveInvoiceNumber.set(value);
  }

  updateReceiveInvoiceDate(value: string): void {
    this.receiveInvoiceDate.set(value || '');
  }

  updateReceiveNotes(value: string): void {
    this.receiveNotes.set(value);
  }

  updateReceiveQuantity(purchaseOrderItemId: number, value: string): void {
    const numeric = Number(value);
    const safe = Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
    this.receiveLines.set(
      this.receiveLines().map((line) =>
        line.purchaseOrderItemId === purchaseOrderItemId
          ? { ...line, receiveQuantity: safe }
          : line
      )
    );
  }

  fillRemainingForLine(purchaseOrderItemId: number): void {
    this.receiveLines.set(
      this.receiveLines().map((line) =>
        line.purchaseOrderItemId === purchaseOrderItemId
          ? { ...line, receiveQuantity: line.pending }
          : line
      )
    );
  }

  fillAllRemaining(): void {
    this.receiveLines.set(this.receiveLines().map((line) => ({ ...line, receiveQuantity: line.pending })));
  }

  submitReceiveGoods(): void {
    if (this.isReceiving()) return;
    const order = this.receivingOrder();
    if (!order) return;

    const validation = this.validateReceivePayload();
    if (validation) {
      this.receiveError.set(validation);
      return;
    }

    const payload: ReceivePurchaseOrderRequest = {
      inwardDate: this.receiveDate(),
      vendorInvoiceNumber: this.receiveInvoiceNumber().trim() || null,
      vendorInvoiceDate: this.receiveInvoiceDate() || null,
      notes: this.receiveNotes().trim() || null,
      items: this.receiveLines()
        .filter((line) => line.receiveQuantity > 0)
        .map((line) => ({
          purchaseOrderItemId: line.purchaseOrderItemId,
          receiveQuantity: line.receiveQuantity,
        })),
    };

    this.isReceiving.set(true);
    this.receiveError.set(null);
    this.purchaseOrderService
      .receivePurchaseOrder(order.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.isReceiving.set(false);
          this.successMessage.set(
            `Inward ${result.inward.inwardNumber} created against ${result.purchaseOrder.poNumber}.`
          );
          this.errorMessage.set(null);
          this.closeReceiveGoods();
          this.refreshMetrics();
          this.loadPurchaseOrders();
        },
        error: (error: HttpErrorResponse) => {
          this.isReceiving.set(false);
          this.receiveError.set(readHttpError(error));
        },
      });
  }

  dismissSuccess(): void {
    this.successMessage.set(null);
  }

  addItem(value?: Partial<PurchaseOrderItemFormValue | PurchaseOrderItem>): void {
    this.lineItems.push(this.createLineItem(value));
  }

  removeItem(index: number): void {
    if (this.lineItems.length <= 1) {
      this.formError.set('Purchase order must have at least one item.');
      return;
    }
    this.lineItems.removeAt(index);
  }

  applySelectedVendor(): void {
    const vendorId = Number(this.purchaseOrderForm.get('vendorId')?.value || 0);
    const vendor = this.vendors().find((item) => item.id === vendorId);
    if (!vendor) return;

    this.purchaseOrderForm.patchValue({
      paymentTermId: vendor.paymentTerm?.id || this.purchaseOrderForm.get('paymentTermId')?.value || 0,
    });

    this.vendorService
      .getVendor(vendorId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fullVendor) => this.patchVendorAddress(fullVendor),
        error: () => undefined,
      });
  }

  applySelectedProduct(index: number): void {
    const group = this.lineItems.at(index) as UntypedFormGroup;
    const productId = Number(group.get('productId')?.value || 0);
    const product = this.products().find((item) => item.id === productId);
    if (!product) return;

    group.patchValue({
      productNameSnapshot: product.name,
      skuSnapshot: product.sku,
      hsnSacCode: product.hsnSacCode || '',
      unit: product.unit || 'PCS',
      unitPrice: product.costPrice || product.sellingPrice || 0,
      cgstRate: product.taxRate?.cgstRate || 0,
      sgstRate: product.taxRate?.sgstRate || 0,
      igstRate: product.taxRate?.igstRate || 0,
    });
  }

  lineTotal(index: number): number {
    return calculateLineTotals(this.lineItems.at(index).getRawValue() as PurchaseOrderItemFormValue).lineTotal;
  }

  formSubtotal(): number {
    return this.lineItems.controls.reduce((total, control) => (
      total + calculateLineTotals(control.getRawValue() as PurchaseOrderItemFormValue).subtotalAmount
    ), 0);
  }

  formTax(): number {
    return this.lineItems.controls.reduce((total, control) => (
      total + calculateLineTotals(control.getRawValue() as PurchaseOrderItemFormValue).taxAmount
    ), 0);
  }

  formTotal(): number {
    return this.lineItems.controls.reduce((total, control) => (
      total + calculateLineTotals(control.getRawValue() as PurchaseOrderItemFormValue).lineTotal
    ), 0);
  }

  initials(order: PurchaseOrderSummary): string {
    return vendorInitials(order.vendor?.name || 'Vendor', order.poNumber);
  }

  effectiveStatus(order: PurchaseOrderSummary): PurchaseOrderDisplayStatus {
    const expectedDate = order.expectedDeliveryDate || '';
    const today = new Date().toISOString().slice(0, 10);
    if ((order.status === 'sent' || order.status === 'partially_received') && expectedDate && expectedDate < today) {
      return 'overdue';
    }
    return order.status;
  }

  canEdit(order: PurchaseOrderSummary): boolean {
    return order.status === 'draft' || order.status === 'sent';
  }

  canSend(order: PurchaseOrderSummary): boolean {
    return order.status === 'draft' && order.itemCount > 0;
  }

  canCancel(order: PurchaseOrderSummary): boolean {
    return order.status === 'draft' || order.status === 'sent';
  }

  canReceive(order: PurchaseOrderSummary): boolean {
    return order.status === 'sent' || order.status === 'partially_received';
  }

  canReceiveDetail(order: PurchaseOrder): boolean {
    if (!this.canReceive(order)) return false;
    return order.items.some((item) => item.quantity > item.receivedQuantity && !!item.productId);
  }

  receiveTotalQuantity(): number {
    return this.receiveLines().reduce((sum, line) => sum + (line.receiveQuantity || 0), 0);
  }

  formatMoney = formatCurrency;
  formatDate = formatDateShort;
  statusLabel = statusLabel;
  statusTone = statusTone;

  private createLineItem(value?: Partial<PurchaseOrderItemFormValue | PurchaseOrderItem>): UntypedFormGroup {
    return this.fb.group({
      productId: [value?.productId || 0],
      productNameSnapshot: [value?.productNameSnapshot || '', [Validators.required, Validators.maxLength(255)]],
      skuSnapshot: [value?.skuSnapshot || ''],
      hsnSacCode: [value?.hsnSacCode || ''],
      quantity: [value?.quantity ?? 1, [Validators.required, Validators.min(0.001)]],
      unit: [value?.unit || 'PCS', [Validators.required, Validators.maxLength(50)]],
      unitPrice: [value?.unitPrice ?? 0, [Validators.required, Validators.min(0)]],
      discountPercent: [value?.discountPercent ?? 0, [Validators.min(0), Validators.max(100)]],
      cgstRate: [value?.cgstRate ?? 0, [Validators.min(0), Validators.max(100)]],
      sgstRate: [value?.sgstRate ?? 0, [Validators.min(0), Validators.max(100)]],
      igstRate: [value?.igstRate ?? 0, [Validators.min(0), Validators.max(100)]],
      sortOrder: [value?.sortOrder ?? 0],
    });
  }

  private resetForm(): void {
    const today = new Date().toISOString().slice(0, 10);
    this.lineItems.clear();
    this.purchaseOrderForm.reset({
      vendorId: 0,
      orderDate: today,
      expectedDeliveryDate: '',
      paymentTermId: 0,
      deliveryAddress: '',
      notes: '',
      assignedTo: 0,
    });
  }

  private patchForm(order: PurchaseOrder): void {
    this.lineItems.clear();
    this.purchaseOrderForm.reset({
      vendorId: order.vendorId,
      orderDate: toDateInputValue(order.orderDate),
      expectedDeliveryDate: order.expectedDeliveryDate ? toDateInputValue(order.expectedDeliveryDate) : '',
      paymentTermId: order.paymentTermId || 0,
      deliveryAddress: order.deliveryAddress || '',
      notes: order.notes || '',
      assignedTo: order.assignedTo?.id || 0,
    });

    for (const item of order.items) {
      this.addItem({
        productId: item.productId || 0,
        productNameSnapshot: item.productNameSnapshot,
        skuSnapshot: item.skuSnapshot || '',
        hsnSacCode: item.hsnSacCode || '',
        quantity: item.quantity,
        unit: item.unit,
        unitPrice: item.unitPrice,
        discountPercent: item.discountPercent,
        cgstRate: item.cgstRate,
        sgstRate: item.sgstRate,
        igstRate: item.igstRate,
        sortOrder: item.sortOrder,
      });
    }

    if (this.lineItems.length === 0) this.addItem();
  }

  private patchVendorAddress(vendor: Vendor): void {
    this.purchaseOrderForm.patchValue({
      deliveryAddress: formatVendorAddress(vendor),
    });
  }

  private validationMessage(): string | null {
    if (this.purchaseOrderForm.invalid) {
      const lineMessage = this.lineItemValidationMessage();
      if (lineMessage) return lineMessage;
      return formValidationMessage(this.purchaseOrderForm, this.fieldLabels);
    }

    if (this.lineItems.length === 0) return 'Purchase order must have at least one item.';

    const orderDate = String(this.purchaseOrderForm.get('orderDate')?.value || '');
    const expectedDeliveryDate = String(this.purchaseOrderForm.get('expectedDeliveryDate')?.value || '');
    if (orderDate && expectedDeliveryDate && new Date(expectedDeliveryDate) < new Date(orderDate)) {
      return 'Expected delivery date cannot be earlier than order date.';
    }

    return null;
  }

  private lineItemValidationMessage(): string | null {
    for (let index = 0; index < this.lineItems.length; index += 1) {
      const group = this.lineItems.at(index) as UntypedFormGroup;
      const line = index + 1;
      if (group.get('productNameSnapshot')?.invalid) return `Line ${line}: product name is required.`;
      if (group.get('quantity')?.invalid) return `Line ${line}: quantity must be greater than 0.`;
      if (group.get('unit')?.invalid) return `Line ${line}: unit is required.`;
      if (group.get('unitPrice')?.invalid) return `Line ${line}: unit price must be 0 or more.`;
      if (group.get('discountPercent')?.invalid) return `Line ${line}: discount must be between 0 and 100.`;
      if (group.get('cgstRate')?.invalid || group.get('sgstRate')?.invalid || group.get('igstRate')?.invalid) {
        return `Line ${line}: tax rates must be between 0 and 100.`;
      }
    }
    return null;
  }

  private currentFilters(): PurchaseOrderListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      status: this.status() === 'all' ? undefined : this.status(),
      fromDate: this.fromDate() || undefined,
      toDate: this.toDate() || undefined,
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }

  private applyPurchaseOrderList(result: PurchaseOrderListResponse): void {
    this.purchaseOrders.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private refreshMetrics(): void {
    this.purchaseOrderService
      .getMetrics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (metrics) => this.metrics.set(metrics),
        error: () => undefined,
      });
  }

  private buildReceiveLines(order: PurchaseOrder) {
    return order.items
      .filter((item) => !!item.productId)
      .map((item) => {
        const ordered = round3(item.quantity);
        const received = round3(item.receivedQuantity);
        const pending = round3(Math.max(0, ordered - received));
        return {
          purchaseOrderItemId: item.id,
          productNameSnapshot: item.productNameSnapshot,
          skuSnapshot: item.skuSnapshot,
          unit: item.unit,
          ordered,
          received,
          pending,
          receiveQuantity: pending,
        };
      });
  }

  private validateReceivePayload(): string | null {
    const date = this.receiveDate();
    if (!date) return 'Receive date is required.';

    const invoice = this.receiveInvoiceNumber().trim();
    if (invoice.length > 100) return 'Vendor invoice number must be 100 characters or fewer.';

    const notes = this.receiveNotes();
    if (notes.length > 4000) return 'Notes must be 4000 characters or fewer.';

    const lines = this.receiveLines();
    if (lines.length === 0) return 'No receivable items found on this purchase order.';

    let positiveLines = 0;
    for (const line of lines) {
      if (!Number.isFinite(line.receiveQuantity) || line.receiveQuantity < 0) {
        return `Receive quantity for ${line.productNameSnapshot} must be 0 or greater.`;
      }
      if (line.receiveQuantity > line.pending + 1e-9) {
        return `Receive quantity for ${line.productNameSnapshot} exceeds pending quantity (${line.pending}).`;
      }
      if (line.receiveQuantity > 0) positiveLines += 1;
    }

    if (positiveLines === 0) {
      return 'Enter receive quantity for at least one item.';
    }

    return null;
  }

  private onSaveSuccess(): void {
    this.isSaving.set(false);
    this.closeForm();
    this.refreshMetrics();
    this.loadPurchaseOrders();
  }

  private onActionSuccess(): void {
    this.actionOrderId.set(null);
    this.refreshMetrics();
    this.loadPurchaseOrders();
  }
}
