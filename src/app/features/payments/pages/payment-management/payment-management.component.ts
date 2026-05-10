import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of, switchMap } from 'rxjs';

import {
  PurchaseOrder,
  PurchaseOrderSummary,
} from '../../../purchase-orders/models/purchase-order.model';
import { PurchaseOrderService } from '../../../purchase-orders/services/purchase-order.service';
import { VendorSummary } from '../../../vendors/models/vendor.model';
import { VendorService } from '../../../vendors/services/vendor.service';
import {
  CreatePaymentRequest,
  Payment,
  PaymentListFilters,
  PaymentListResponse,
  PaymentMode,
  PaymentStatus,
  PayableInward,
  VendorPayable,
} from '../../models/payment.model';
import { PaymentService } from '../../services/payment.service';
import {
  PAYMENT_MODE_OPTIONS,
  formatCurrency,
  formatDateShort,
  paymentModeLabel,
  paymentStatusLabel,
  paymentStatusTone,
  readHttpError,
  requiresChequeNumber,
  requiresTransactionReference,
  vendorInitials,
} from '../../utils/payment.utils';

type StatusFilter = PaymentStatus | 'all';

const todayIso = (): string => new Date().toISOString().slice(0, 10);

@Component({
  selector: 'app-payment-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './payment-management.component.html',
  styleUrl: './payment-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentManagementComponent implements OnInit {
  private readonly paymentService = inject(PaymentService);
  private readonly vendorService = inject(VendorService);
  private readonly purchaseOrderService = inject(PurchaseOrderService);
  private readonly destroyRef = inject(DestroyRef);

  readonly payments = signal<ReadonlyArray<Payment>>([]);
  readonly vendors = signal<ReadonlyArray<VendorSummary>>([]);
  readonly purchaseOrders = signal<ReadonlyArray<PurchaseOrderSummary>>([]);
  readonly payableInwards = signal<ReadonlyArray<PayableInward>>([]);
  readonly selectedPurchaseOrderDetail = signal<PurchaseOrder | null>(null);
  readonly payable = signal<VendorPayable | null>(null);
  readonly isLoading = signal(false);
  readonly isFormOpen = signal(false);
  readonly isSaving = signal(false);
  readonly isLoadingPayable = signal(false);
  readonly isLoadingInwards = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly actionPaymentId = signal<number | null>(null);

  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly status = signal<StatusFilter>('all');
  readonly vendorFilter = signal<number | null>(null);
  readonly fromDate = signal<string | null>(null);
  readonly toDate = signal<string | null>(null);
  readonly sortBy = signal('createdAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');

  readonly pageStart = computed(() => this.totalItems() === 0 ? 0 : (this.page() - 1) * this.limit() + 1);
  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly statusOptions: ReadonlyArray<{ value: StatusFilter; label: string }> = [
    { value: 'all', label: 'All statuses' },
    { value: 'completed', label: 'Completed' },
    { value: 'pending', label: 'Pending' },
    { value: 'failed', label: 'Failed' },
    { value: 'reversed', label: 'Reversed' },
  ];

  readonly paymentModeOptions = PAYMENT_MODE_OPTIONS;

  readonly form = signal({
    vendorId: 0,
    purchaseOrderId: 0,
    inwardId: 0,
    paymentDate: todayIso(),
    paymentMode: 'bank_transfer' as PaymentMode,
    amount: 0,
    bankName: '',
    chequeNumber: '',
    transactionReference: '',
    notes: '',
  });

  readonly chequeRequired = computed(() => requiresChequeNumber(this.form().paymentMode));
  readonly txnRefRequired = computed(() => requiresTransactionReference(this.form().paymentMode));

  readonly totalCompleted = computed(() =>
    this.payments()
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + p.amount, 0)
  );

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      payments: this.paymentService.listPayments(this.currentFilters()),
      vendors: this.vendorService.listVendors({
        page: 1,
        limit: 100,
        isActive: true,
        sortBy: 'name',
        sortOrder: 'asc',
      }),
      purchaseOrders: this.purchaseOrderService.listPurchaseOrders({
        page: 1,
        limit: 100,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ payments, vendors, purchaseOrders }) => {
          this.applyPaymentList(payments);
          this.vendors.set(vendors.items);
          this.purchaseOrders.set(purchaseOrders.items);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadPayments(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.paymentService
      .listPayments(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyPaymentList(result);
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
    this.loadPayments();
  }

  applyStatus(value: string): void {
    const next = this.statusOptions.some((option) => option.value === value)
      ? value as StatusFilter
      : 'all';
    this.status.set(next);
    this.page.set(1);
    this.loadPayments();
  }

  applyVendorFilter(value: string): void {
    const numeric = Number(value);
    this.vendorFilter.set(numeric > 0 ? numeric : null);
    this.page.set(1);
    this.loadPayments();
  }

  applyFromDate(value: string): void {
    this.fromDate.set(value || null);
    this.page.set(1);
    this.loadPayments();
  }

  applyToDate(value: string): void {
    this.toDate.set(value || null);
    this.page.set(1);
    this.loadPayments();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value) || 10);
    this.page.set(1);
    this.loadPayments();
  }

  goToPage(value: number): void {
    if (value < 1 || value > this.totalPages() || value === this.page()) return;
    this.page.set(value);
    this.loadPayments();
  }

  openForm(prefill?: { vendorId?: number; purchaseOrderId?: number; inwardId?: number }): void {
    this.formError.set(null);
    this.payable.set(null);
    this.payableInwards.set([]);
    this.selectedPurchaseOrderDetail.set(null);
    this.form.set({
      vendorId: prefill?.vendorId || 0,
      purchaseOrderId: prefill?.purchaseOrderId || 0,
      inwardId: prefill?.inwardId || 0,
      paymentDate: todayIso(),
      paymentMode: 'bank_transfer',
      amount: 0,
      bankName: '',
      chequeNumber: '',
      transactionReference: '',
      notes: '',
    });
    this.isFormOpen.set(true);
    if (prefill?.vendorId) {
      this.refreshPayable();
      this.loadVendorInwards();
      if (prefill.purchaseOrderId) this.loadPurchaseOrderDetail(prefill.purchaseOrderId);
    }
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.formError.set(null);
    this.payable.set(null);
    this.payableInwards.set([]);
    this.selectedPurchaseOrderDetail.set(null);
  }

  updateField<K extends keyof ReturnType<typeof this.form>>(field: K, value: ReturnType<typeof this.form>[K]): void {
    this.form.set({ ...this.form(), [field]: value });
  }

  selectVendor(value: string): void {
    const vendorId = Number(value) || 0;
    this.form.set({
      ...this.form(),
      vendorId,
      purchaseOrderId: 0,
      inwardId: 0,
    });
    this.selectedPurchaseOrderDetail.set(null);
    if (vendorId > 0) {
      this.refreshPayable();
      this.loadVendorInwards();
    } else {
      this.payable.set(null);
      this.payableInwards.set([]);
    }
  }

  selectPurchaseOrder(value: string): void {
    const purchaseOrderId = Number(value) || 0;
    this.form.set({ ...this.form(), purchaseOrderId, inwardId: 0 });
    if (purchaseOrderId > 0) {
      this.loadPurchaseOrderDetail(purchaseOrderId);
    } else {
      this.selectedPurchaseOrderDetail.set(null);
    }
    if (this.form().vendorId > 0) {
      this.refreshPayable();
      this.loadVendorInwards();
    }
  }

  selectInward(value: string): void {
    const inwardId = Number(value) || 0;
    const selected = this.payableInwards().find((inward) => inward.id === inwardId);
    const previousPurchaseOrderId = this.form().purchaseOrderId;
    const purchaseOrderId = selected?.purchaseOrderId || previousPurchaseOrderId;
    this.form.set({
      ...this.form(),
      inwardId,
      purchaseOrderId,
    });
    if (purchaseOrderId > 0 && purchaseOrderId !== previousPurchaseOrderId) {
      this.loadPurchaseOrderDetail(purchaseOrderId);
    }
    if (this.form().vendorId > 0) this.refreshPayable();
  }

  selectPaymentMode(value: string): void {
    this.form.set({ ...this.form(), paymentMode: value as PaymentMode });
  }

  setAmount(value: string): void {
    const numeric = Number(value);
    this.form.set({ ...this.form(), amount: Number.isFinite(numeric) ? numeric : 0 });
  }

  fillOutstanding(): void {
    const outstanding = this.payable()?.outstandingAmount ?? 0;
    if (outstanding > 0) this.form.set({ ...this.form(), amount: outstanding });
  }

  vendorOptions(): ReadonlyArray<VendorSummary> {
    return this.vendors();
  }

  purchaseOrderOptions(): ReadonlyArray<PurchaseOrderSummary> {
    const vendorId = this.form().vendorId;
    if (!vendorId) return [];
    return this.purchaseOrders().filter((po) => po.vendorId === vendorId && po.status !== 'cancelled');
  }

  payableInwardOptions(): ReadonlyArray<PayableInward> {
    return this.payableInwards();
  }

  submit(): void {
    if (this.isSaving()) return;
    const validation = this.validate();
    if (validation) {
      this.formError.set(validation);
      return;
    }

    const value = this.form();
    const payload: CreatePaymentRequest = {
      vendorId: value.vendorId,
      purchaseOrderId: value.purchaseOrderId > 0 ? value.purchaseOrderId : null,
      inwardId: value.inwardId > 0 ? value.inwardId : null,
      paymentDate: value.paymentDate,
      paymentMode: value.paymentMode,
      amount: Math.round(value.amount * 100) / 100,
      bankName: value.bankName.trim() || null,
      chequeNumber: value.chequeNumber.trim() || null,
      transactionReference: value.transactionReference.trim() || null,
      notes: value.notes.trim() || null,
    };

    this.isSaving.set(true);
    this.formError.set(null);
    this.paymentService
      .recordPayment(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.isSaving.set(false);
          this.successMessage.set(
            `Payment ${result.payment.paymentNumber} recorded. Outstanding now ${formatCurrency(result.payable.outstandingAmount)}.`
          );
          this.errorMessage.set(null);
          this.closeForm();
          this.loadPayments();
        },
        error: (error: HttpErrorResponse) => {
          this.isSaving.set(false);
          this.formError.set(readHttpError(error));
        },
      });
  }

  reverse(payment: Payment, event?: Event): void {
    event?.stopPropagation();
    if (payment.status !== 'completed' || this.actionPaymentId() !== null) return;
    if (!window.confirm(`Reverse payment ${payment.paymentNumber}? This cannot be undone.`)) return;

    this.actionPaymentId.set(payment.id);
    this.paymentService
      .reversePayment(payment.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.actionPaymentId.set(null);
          this.successMessage.set(
            `Payment ${result.payment.paymentNumber} reversed. Outstanding now ${formatCurrency(result.payable.outstandingAmount)}.`
          );
          this.loadPayments();
        },
        error: (error: HttpErrorResponse) => {
          this.actionPaymentId.set(null);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  dismissSuccess(): void {
    this.successMessage.set(null);
  }

  dismissError(): void {
    this.errorMessage.set(null);
  }

  vendorAvatar(payment: Payment): string {
    return vendorInitials(payment.vendor?.name || 'Vendor', payment.paymentNumber);
  }

  formatMoney = formatCurrency;
  formatDate = formatDateShort;
  modeLabel = paymentModeLabel;
  statusLabel = paymentStatusLabel;
  statusTone = paymentStatusTone;

  private currentFilters(): PaymentListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      vendorId: this.vendorFilter() || undefined,
      status: this.status() === 'all' ? undefined : this.status(),
      fromDate: this.fromDate() || undefined,
      toDate: this.toDate() || undefined,
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }

  private applyPaymentList(result: PaymentListResponse): void {
    this.payments.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private validate(): string | null {
    const value = this.form();
    if (!value.vendorId || value.vendorId <= 0) return 'Vendor is required.';
    if (!value.paymentDate) return 'Payment date is required.';
    if (!value.paymentMode) return 'Payment mode is required.';
    if (!Number.isFinite(value.amount) || value.amount <= 0) return 'Amount must be greater than zero.';

    if (this.chequeRequired() && !value.chequeNumber.trim()) {
      return 'Cheque number is required for cheque payments.';
    }
    if (this.txnRefRequired() && !value.transactionReference.trim()) {
      return 'Transaction reference is required for NEFT / RTGS / UPI / bank transfers.';
    }
    if (value.bankName.length > 100) return 'Bank name must be 100 characters or fewer.';
    if (value.chequeNumber.length > 50) return 'Cheque number must be 50 characters or fewer.';
    if (value.transactionReference.length > 100) {
      return 'Transaction reference must be 100 characters or fewer.';
    }
    if (value.notes.length > 4000) return 'Notes must be 4000 characters or fewer.';

    const outstanding = this.payable()?.outstandingAmount;
    if (outstanding !== undefined && value.amount > outstanding + 0.01) {
      return `Amount cannot exceed outstanding payable (${formatCurrency(outstanding)}).`;
    }
    return null;
  }

  private refreshPayable(): void {
    const value = this.form();
    if (!value.vendorId) {
      this.payable.set(null);
      return;
    }

    this.isLoadingPayable.set(true);
    this.paymentService
      .getVendorPayable(value.vendorId, {
        purchaseOrderId: value.purchaseOrderId > 0 ? value.purchaseOrderId : null,
        inwardId: value.inwardId > 0 ? value.inwardId : null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (payable) => {
          this.payable.set(payable);
          this.isLoadingPayable.set(false);
        },
        error: () => {
          this.isLoadingPayable.set(false);
        },
      });
  }

  private loadVendorInwards(): void {
    const value = this.form();
    if (!value.vendorId) {
      this.payableInwards.set([]);
      return;
    }

    this.isLoadingInwards.set(true);
    this.paymentService
      .listVendorPayableInwards(value.vendorId, {
        purchaseOrderId: value.purchaseOrderId > 0 ? value.purchaseOrderId : null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (inwards) => {
          this.payableInwards.set(inwards);
          this.isLoadingInwards.set(false);
        },
        error: () => {
          this.payableInwards.set([]);
          this.isLoadingInwards.set(false);
        },
      });
  }

  private loadPurchaseOrderDetail(purchaseOrderId: number): void {
    this.purchaseOrderService
      .getPurchaseOrder(purchaseOrderId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((detail) => {
          this.selectedPurchaseOrderDetail.set(detail);
          return of(detail);
        })
      )
      .subscribe({
        next: () => undefined,
        error: () => this.selectedPurchaseOrderDetail.set(null),
      });
  }
}
