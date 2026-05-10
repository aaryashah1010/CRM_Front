import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule, UntypedFormArray, UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import { Customer, CustomerSummary, PaymentTerm } from '../../../customers/models/customer.model';
import { CustomerService } from '../../../customers/services/customer.service';
import { ProductSummary } from '../../../products/models/product.model';
import { ProductService } from '../../../products/services/product.service';
import {
  Invoice,
  InvoiceItem,
  InvoiceListFilters,
  InvoiceListResponse,
  InvoiceMetrics,
  InvoiceStatus,
  InvoiceSummary,
  ReceiptPaymentMode,
  RecordReceiptRequest,
} from '../../models/invoice.model';
import { InvoiceService } from '../../services/invoice.service';
import {
  InvoiceFormValue,
  InvoiceItemFormValue,
  addDays,
  buildInvoicePayload,
  calculateLineTotals,
  customerInitials,
  formatAddress,
  formatCurrency,
  formatDateShort,
  readHttpError,
  statusLabel,
  statusTone,
  toDateInputValue,
} from '../../utils/invoice.utils';

type StatusFilterValue = InvoiceStatus | 'all';
type InvoiceFormMode = 'create' | 'edit';

@Component({
  selector: 'app-invoice-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './invoice-management.component.html',
  styleUrl: './invoice-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceManagementComponent implements OnInit {
  private readonly fb = inject(UntypedFormBuilder);
  private readonly invoiceService = inject(InvoiceService);
  private readonly customerService = inject(CustomerService);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private openedInvoiceFromRoute = false;

  readonly invoices = signal<ReadonlyArray<InvoiceSummary>>([]);
  readonly customers = signal<ReadonlyArray<CustomerSummary>>([]);
  readonly products = signal<ReadonlyArray<ProductSummary>>([]);
  readonly paymentTerms = signal<ReadonlyArray<PaymentTerm>>([]);
  readonly metrics = signal<InvoiceMetrics | null>(null);
  readonly selectedInvoice = signal<Invoice | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly isFormOpen = signal(false);
  readonly isDetailOpen = signal(false);
  readonly isReceiptOpen = signal(false);
  readonly formMode = signal<InvoiceFormMode>('create');
  readonly actionInvoiceId = signal<number | null>(null);
  readonly receiptInvoice = signal<InvoiceSummary | Invoice | null>(null);
  readonly isRecordingReceipt = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly receiptError = signal<string | null>(null);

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
    { value: 'issued', label: 'Issued' },
    { value: 'partially_paid', label: 'Partially Paid' },
    { value: 'paid', label: 'Paid' },
    { value: 'overdue', label: 'Overdue' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  readonly paymentModeOptions: ReadonlyArray<{ value: ReceiptPaymentMode; label: string }> = [
    { value: 'bank_transfer', label: 'Bank transfer' },
    { value: 'upi', label: 'UPI' },
    { value: 'neft', label: 'NEFT' },
    { value: 'rtgs', label: 'RTGS' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'cash', label: 'Cash' },
    { value: 'other', label: 'Other' },
  ];

  readonly invoiceForm = this.fb.group({
    customerId: [0, [Validators.required, Validators.min(1)]],
    invoiceDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
    dueDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
    paymentTermId: [0],
    billingAddress: [''],
    shippingAddress: [''],
    customerGstSnapshot: [''],
    notes: [''],
    items: this.fb.array([]),
  });

  readonly receiptForm = this.fb.group({
    amount: [0, [Validators.required, Validators.min(0.01)]],
    receiptDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
    paymentMode: ['bank_transfer' satisfies ReceiptPaymentMode, [Validators.required]],
    bankName: [''],
    chequeNumber: [''],
    transactionReference: [''],
    paymentDate: [''],
    notes: [''],
  });

  private readonly fieldLabels = {
    customerId: 'Customer',
    invoiceDate: 'Invoice date',
    dueDate: 'Due date',
    paymentTermId: 'Payment term',
    billingAddress: 'Billing address',
    shippingAddress: 'Shipping address',
    customerGstSnapshot: 'Customer GST number',
    notes: 'Notes',
  };

  private readonly receiptFieldLabels = {
    amount: 'Receipt amount',
    receiptDate: 'Receipt date',
    paymentMode: 'Payment mode',
    bankName: 'Bank name',
    chequeNumber: 'Cheque number',
    transactionReference: 'Transaction reference',
    paymentDate: 'Payment date',
    notes: 'Notes',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  get lineItems(): UntypedFormArray {
    return this.invoiceForm.get('items') as UntypedFormArray;
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      metrics: this.invoiceService.getMetrics(),
      invoices: this.invoiceService.listInvoices(this.currentFilters()),
      customers: this.customerService.listCustomers({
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
      paymentTerms: this.customerService.getPaymentTerms(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ metrics, invoices, customers, products, paymentTerms }) => {
          this.metrics.set(metrics);
          this.customers.set(customers.items);
          this.products.set(products.items);
          this.paymentTerms.set(paymentTerms);
          this.applyInvoiceList(invoices);
          this.isLoading.set(false);
          this.openInvoiceFromRoute();
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadInvoices(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.invoiceService
      .listInvoices(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyInvoiceList(result);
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
    this.loadInvoices();
  }

  applyStatusFilter(value: string): void {
    const next = this.statusOptions.some((option) => option.value === value)
      ? value as StatusFilterValue
      : 'all';
    this.status.set(next);
    this.page.set(1);
    this.loadInvoices();
  }

  applyFromDate(value: string): void {
    this.fromDate.set(value || null);
    this.page.set(1);
    this.loadInvoices();
  }

  applyToDate(value: string): void {
    this.toDate.set(value || null);
    this.page.set(1);
    this.loadInvoices();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadInvoices();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadInvoices();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedInvoice.set(null);
    this.formError.set(null);
    this.resetForm();
    this.addItem();
    this.isFormOpen.set(true);
  }

  openEditForm(invoice: InvoiceSummary, event?: Event): void {
    event?.stopPropagation();
    if (!this.canEdit(invoice) || this.isFetching()) return;

    this.isFetching.set(true);
    this.invoiceService
      .getInvoice(invoice.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => {
          this.isFetching.set(false);
          this.formMode.set('edit');
          this.selectedInvoice.set(detail);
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
    this.selectedInvoice.set(null);
    this.formError.set(null);
  }

  viewInvoice(invoiceId: number): void {
    if (this.isFetching()) return;

    this.isFetching.set(true);
    this.errorMessage.set(null);
    this.invoiceService
      .getInvoice(invoiceId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (invoice) => {
          this.selectedInvoice.set(invoice);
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
    this.selectedInvoice.set(null);
  }

  saveInvoice(): void {
    this.formError.set(null);

    const validationMessage = this.validationMessage();
    if (validationMessage) {
      this.invoiceForm.markAllAsTouched();
      this.formError.set(validationMessage);
      return;
    }

    this.isSaving.set(true);
    const payload = buildInvoicePayload(this.invoiceForm.getRawValue() as InvoiceFormValue);
    const request = this.formMode() === 'create'
      ? this.invoiceService.createInvoice(payload)
      : this.invoiceService.updateInvoice(this.selectedInvoice()!.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  issueInvoice(invoice: InvoiceSummary, event?: Event): void {
    event?.stopPropagation();
    if (!this.canIssue(invoice) || this.actionInvoiceId() !== null) return;

    this.actionInvoiceId.set(invoice.id);
    this.invoiceService
      .issueInvoice(invoice.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onActionSuccess(),
        error: (error: HttpErrorResponse) => {
          this.actionInvoiceId.set(null);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  cancelInvoice(invoice: InvoiceSummary, event?: Event): void {
    event?.stopPropagation();
    if (!this.canCancel(invoice) || this.actionInvoiceId() !== null) return;
    if (!window.confirm(`Cancel invoice ${invoice.invoiceNumber}?`)) return;

    this.actionInvoiceId.set(invoice.id);
    this.invoiceService
      .cancelInvoice(invoice.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onActionSuccess(),
        error: (error: HttpErrorResponse) => {
          this.actionInvoiceId.set(null);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  openReceiptForm(invoice: InvoiceSummary | Invoice, event?: Event): void {
    event?.stopPropagation();
    if (!this.canRecordReceipt(invoice) || this.isRecordingReceipt()) return;

    this.receiptInvoice.set(invoice);
    this.receiptError.set(null);
    this.receiptForm.reset({
      amount: invoice.outstandingAmount,
      receiptDate: new Date().toISOString().slice(0, 10),
      paymentMode: 'bank_transfer',
      bankName: '',
      chequeNumber: '',
      transactionReference: '',
      paymentDate: '',
      notes: '',
    });
    this.isReceiptOpen.set(true);
  }

  closeReceiptForm(): void {
    this.isReceiptOpen.set(false);
    this.receiptInvoice.set(null);
    this.receiptError.set(null);
    this.isRecordingReceipt.set(false);
  }

  recordReceipt(): void {
    this.receiptError.set(null);

    const validationMessage = this.receiptValidationMessage();
    if (validationMessage) {
      this.receiptForm.markAllAsTouched();
      this.receiptError.set(validationMessage);
      return;
    }

    const invoice = this.receiptInvoice();
    if (!invoice) return;

    this.isRecordingReceipt.set(true);
    const value = this.receiptForm.getRawValue();
    const payload: RecordReceiptRequest = {
      receiptDate: String(value.receiptDate),
      paymentMode: value.paymentMode as ReceiptPaymentMode,
      amount: Number(value.amount),
      bankName: this.toNullable(value.bankName),
      chequeNumber: this.toNullable(value.chequeNumber),
      transactionReference: this.toNullable(value.transactionReference),
      paymentDate: this.toNullable(value.paymentDate),
      notes: this.toNullable(value.notes),
    };

    this.invoiceService
      .recordReceipt(invoice.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ invoice: updatedInvoice }) => {
          this.isRecordingReceipt.set(false);
          this.isReceiptOpen.set(false);
          this.receiptInvoice.set(null);
          this.receiptError.set(null);

          if (this.isDetailOpen() && this.selectedInvoice()?.id === updatedInvoice.id) {
            this.selectedInvoice.set(updatedInvoice);
          }

          this.refreshMetrics();
          this.loadInvoices();
        },
        error: (error: HttpErrorResponse) => {
          this.receiptError.set(readHttpError(error));
          this.isRecordingReceipt.set(false);
        },
      });
  }

  addItem(value?: Partial<InvoiceItemFormValue>): void {
    this.lineItems.push(this.createLineItem(value));
  }

  removeItem(index: number): void {
    if (this.lineItems.length <= 1) {
      this.formError.set('Invoice must have at least one item.');
      return;
    }
    this.lineItems.removeAt(index);
  }

  applySelectedCustomer(): void {
    const customerId = Number(this.invoiceForm.get('customerId')?.value || 0);
    const customer = this.customers().find((item) => item.id === customerId);
    if (!customer) return;

    this.invoiceForm.patchValue({
      customerGstSnapshot: customer.gstNumber || '',
      paymentTermId: customer.paymentTerm?.id || this.invoiceForm.get('paymentTermId')?.value || 0,
    });
    if (customer.paymentTerm?.id) this.applySelectedPaymentTerm();

    this.customerService
      .getCustomer(customerId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fullCustomer) => this.patchCustomerAddresses(fullCustomer),
        error: () => undefined,
      });
  }

  applySelectedPaymentTerm(): void {
    const paymentTermId = Number(this.invoiceForm.get('paymentTermId')?.value || 0);
    const term = this.paymentTerms().find((item) => item.id === paymentTermId);
    if (!term) return;

    const invoiceDate = String(this.invoiceForm.get('invoiceDate')?.value || new Date().toISOString().slice(0, 10));
    this.invoiceForm.patchValue({ dueDate: addDays(invoiceDate, term.days) });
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
      unitPrice: product.sellingPrice,
      cgstRate: product.taxRate?.cgstRate || 0,
      sgstRate: product.taxRate?.sgstRate || 0,
      igstRate: product.taxRate?.igstRate || 0,
    });
  }

  lineTotal(index: number): number {
    return calculateLineTotals(this.lineItems.at(index).getRawValue() as InvoiceItemFormValue).lineTotal;
  }

  formSubtotal(): number {
    return this.lineItems.controls.reduce((total, control) => (
      total + calculateLineTotals(control.getRawValue() as InvoiceItemFormValue).subtotalAmount
    ), 0);
  }

  formTax(): number {
    return this.lineItems.controls.reduce((total, control) => (
      total + calculateLineTotals(control.getRawValue() as InvoiceItemFormValue).taxAmount
    ), 0);
  }

  formTotal(): number {
    return this.lineItems.controls.reduce((total, control) => (
      total + calculateLineTotals(control.getRawValue() as InvoiceItemFormValue).lineTotal
    ), 0);
  }

  initials(invoice: InvoiceSummary): string {
    return customerInitials(invoice.customer?.name || 'Customer', invoice.invoiceNumber);
  }

  effectiveStatus(invoice: InvoiceSummary): InvoiceStatus {
    if (
      invoice.status !== 'paid'
      && invoice.status !== 'cancelled'
      && invoice.outstandingAmount > 0
      && invoice.dueDate
      && new Date(invoice.dueDate) < new Date(new Date().toISOString().slice(0, 10))
    ) {
      return 'overdue';
    }
    return invoice.status;
  }

  canEdit(invoice: InvoiceSummary): boolean {
    return invoice.status === 'draft';
  }

  canIssue(invoice: InvoiceSummary): boolean {
    return invoice.status === 'draft' && invoice.itemCount > 0;
  }

  canCancel(invoice: InvoiceSummary): boolean {
    return invoice.status !== 'cancelled' && invoice.paidAmount <= 0;
  }

  canRecordReceipt(invoice: InvoiceSummary): boolean {
    return ['issued', 'partially_paid', 'overdue'].includes(this.effectiveStatus(invoice))
      && invoice.outstandingAmount > 0;
  }

  formatMoney = formatCurrency;
  formatDate = formatDateShort;
  statusLabel = statusLabel;
  statusTone = statusTone;

  private createLineItem(value?: Partial<InvoiceItemFormValue | InvoiceItem>): UntypedFormGroup {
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
    this.invoiceForm.reset({
      customerId: 0,
      invoiceDate: today,
      dueDate: today,
      paymentTermId: 0,
      billingAddress: '',
      shippingAddress: '',
      customerGstSnapshot: '',
      notes: '',
    });
  }

  private patchForm(invoice: Invoice): void {
    this.lineItems.clear();
    this.invoiceForm.reset({
      customerId: invoice.customerId,
      invoiceDate: toDateInputValue(invoice.invoiceDate),
      dueDate: toDateInputValue(invoice.dueDate),
      paymentTermId: invoice.paymentTermId || 0,
      billingAddress: invoice.billingAddress || '',
      shippingAddress: invoice.shippingAddress || '',
      customerGstSnapshot: invoice.customerGstSnapshot || invoice.customer?.gstNumber || '',
      notes: invoice.notes || '',
    });

    for (const item of invoice.items) {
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

  private patchCustomerAddresses(customer: Customer): void {
    const billing = customer.addresses.find((address) => address.addressType === 'billing' && address.isDefault)
      || customer.addresses.find((address) => address.addressType === 'billing');
    const shipping = customer.addresses.find((address) => address.addressType === 'shipping' && address.isDefault)
      || customer.addresses.find((address) => address.addressType === 'shipping');

    this.invoiceForm.patchValue({
      billingAddress: formatAddress(billing),
      shippingAddress: formatAddress(shipping),
    });
  }

  private validationMessage(): string | null {
    if (this.invoiceForm.invalid) {
      const lineMessage = this.lineItemValidationMessage();
      if (lineMessage) return lineMessage;
      return formValidationMessage(this.invoiceForm, this.fieldLabels);
    }

    if (this.lineItems.length === 0) return 'Invoice must have at least one item.';

    const invoiceDate = String(this.invoiceForm.get('invoiceDate')?.value || '');
    const dueDate = String(this.invoiceForm.get('dueDate')?.value || '');
    if (invoiceDate && dueDate && new Date(dueDate) < new Date(invoiceDate)) {
      return 'Due date cannot be earlier than invoice date.';
    }

    return null;
  }

  private receiptValidationMessage(): string | null {
    if (this.receiptForm.invalid) {
      return formValidationMessage(this.receiptForm, this.receiptFieldLabels);
    }

    const invoice = this.receiptInvoice();
    const amount = Number(this.receiptForm.get('amount')?.value || 0);
    if (!invoice) return 'Select an invoice before recording a receipt.';
    if (amount <= 0) return 'Receipt amount must be greater than 0.';
    if (amount > invoice.outstandingAmount) return 'Receipt amount cannot exceed the invoice balance due.';

    const paymentMode = this.receiptForm.get('paymentMode')?.value as ReceiptPaymentMode;
    const chequeNumber = String(this.receiptForm.get('chequeNumber')?.value || '').trim();
    const transactionReference = String(this.receiptForm.get('transactionReference')?.value || '').trim();

    if (paymentMode === 'cheque' && !chequeNumber) {
      return 'Cheque number is required for cheque receipts.';
    }

    if (['neft', 'rtgs', 'upi', 'bank_transfer'].includes(paymentMode) && !transactionReference) {
      return 'Transaction reference is required for this payment mode.';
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

  private toNullable(value: unknown): string | null {
    const trimmed = String(value ?? '').trim();
    return trimmed ? trimmed : null;
  }

  private currentFilters(): InvoiceListFilters {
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

  private applyInvoiceList(result: InvoiceListResponse): void {
    this.invoices.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private refreshMetrics(): void {
    this.invoiceService
      .getMetrics()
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
    this.loadInvoices();
  }

  private onActionSuccess(): void {
    this.actionInvoiceId.set(null);
    this.refreshMetrics();
    this.loadInvoices();
  }

  private openInvoiceFromRoute(): void {
    if (this.openedInvoiceFromRoute) return;

    const invoiceId = Number(this.route.snapshot.queryParamMap.get('invoiceId'));
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) return;

    this.openedInvoiceFromRoute = true;
    this.viewInvoice(invoiceId);
  }
}
