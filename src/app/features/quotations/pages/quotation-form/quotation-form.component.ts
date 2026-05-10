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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, forkJoin, startWith } from 'rxjs';

import { CustomerService } from '../../../customers/services/customer.service';
import { CustomerSummary } from '../../../customers/models/customer.model';
import { PaymentTerm } from '../../../customers/models/customer.model';
import { ProductService } from '../../../products/services/product.service';
import { ProductSummary } from '../../../products/models/product.model';

import {
  Quotation,
  QuotationStatus,
  SaveQuotationItemRequest,
  SaveQuotationRequest,
} from '../../models/quotation.model';
import { QuotationService } from '../../services/quotation.service';
import {
  PreviewItemTotals,
  PreviewOrderTotals,
  addDaysIso,
  formatCurrency,
  formatDateShort,
  previewItemTotals,
  previewOrderTotals,
  readHttpError,
  statusLabel,
  statusTone,
  todayIso,
} from '../../utils/quotation.utils';

interface ItemFormShape {
  productId: number | null;
  productNameSnapshot: string;
  skuSnapshot: string;
  hsnSacCode: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountPercent: number;
  cgstRate: number;
  sgstRate: number;
  igstRate: number;
}

interface QuotationFormShape {
  customerId: number;
  quotationDate: string;
  validUntil: string;
  paymentTermId: number | null;
  assignedTo: number | null;
  billingAddress: string;
  shippingAddress: string;
  termsAndConditions: string;
  notes: string;
  items: ItemFormShape[];
}

@Component({
  selector: 'app-quotation-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './quotation-form.component.html',
  styleUrl: './quotation-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuotationFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly quotationService = inject(QuotationService);
  private readonly customerService = inject(CustomerService);
  private readonly productService = inject(ProductService);

  private readonly routeId = this.route.snapshot.paramMap.get('quotationId');
  private readonly editingId = this.routeId && /^\d+$/.test(this.routeId) ? Number(this.routeId) : null;

  readonly mode = signal<'create' | 'edit'>(this.editingId ? 'edit' : 'create');
  readonly quotation = signal<Quotation | null>(null);
  readonly customers = signal<ReadonlyArray<CustomerSummary>>([]);
  readonly products = signal<ReadonlyArray<ProductSummary>>([]);
  readonly paymentTerms = signal<ReadonlyArray<PaymentTerm>>([]);

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isWorkingAction = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly status = computed<QuotationStatus | null>(() => this.quotation()?.status ?? null);

  readonly isEditable = computed(() => {
    const status = this.status();
    return this.mode() === 'create' || status === 'draft' || status === 'sent';
  });

  readonly canSend = computed(() => this.mode() === 'edit' && this.status() === 'draft');
  readonly canApprove = computed(() => this.mode() === 'edit' && this.status() === 'sent');
  readonly canReject = computed(() => this.mode() === 'edit' && (this.status() === 'draft' || this.status() === 'sent'));
  readonly canExpire = computed(() => this.mode() === 'edit' && this.status() === 'sent');
  readonly canConvert = computed(() => this.mode() === 'edit' && this.status() === 'approved');

  readonly quotationForm = this.fb.nonNullable.group({
    customerId: [0, [Validators.required, Validators.min(1)]],
    quotationDate: [todayIso(), [Validators.required]],
    validUntil: [addDaysIso(todayIso(), 30), [Validators.required]],
    paymentTermId: this.fb.control<number | null>(null),
    assignedTo: this.fb.control<number | null>(null),
    billingAddress: [''],
    shippingAddress: [''],
    termsAndConditions: ['1. Validity: This quotation is valid for 30 days from the date of issue.\n2. Delivery: Estimated delivery time is 14-21 business days upon receipt of advance payment.\n3. Payment: 50% Advance, 50% Net 30 days from date of shipment.\n4. Taxes: All prices are inclusive of GST as specified above.'],
    notes: [''],
    items: this.fb.array([this.createItem()]),
  });

  // Mirror items value as a signal so totals are reactive in the template (OnPush + signals).
  readonly itemsSignal = toSignal(
    this.quotationForm.controls.items.valueChanges.pipe(
      startWith(this.quotationForm.controls.items.getRawValue() as ItemFormShape[])
    ),
    { initialValue: this.quotationForm.controls.items.getRawValue() as ItemFormShape[] }
  );

  readonly orderTotals = computed<PreviewOrderTotals>(() => previewOrderTotals(this.itemsSignal()));

  formatCurrency = formatCurrency;
  formatDate = formatDateShort;
  statusLabel = statusLabel;
  statusTone = statusTone;

  ngOnInit(): void {
    this.loadInitialData();
  }

  // ---- form helpers --------------------------------------------------------

  get items(): FormArray<FormGroup> {
    return this.quotationForm.controls.items as FormArray<FormGroup>;
  }

  itemTotals(index: number): PreviewItemTotals {
    return previewItemTotals(this.itemsSignal()[index] ?? this.emptyItem());
  }

  addItem(): void {
    if (!this.isEditable()) return;
    this.items.push(this.createItem());
  }

  removeItem(index: number): void {
    if (!this.isEditable()) return;
    if (this.items.length === 1) {
      this.formError.set('A quotation must have at least one item.');
      return;
    }
    this.items.removeAt(index);
  }

  onProductSelected(index: number, productId: number | null): void {
    if (!productId) return;
    const product = this.products().find((p) => p.id === productId);
    if (!product) return;

    const group = this.items.at(index);
    const tax = product.taxRate;
    group.patchValue({
      productId: product.id,
      productNameSnapshot: product.name,
      skuSnapshot: product.sku,
      hsnSacCode: product.hsnSacCode || '',
      unit: product.unit || 'PCS',
      unitPrice: product.sellingPrice,
      cgstRate: tax?.cgstRate ?? 0,
      sgstRate: tax?.sgstRate ?? 0,
      igstRate: tax?.igstRate ?? 0,
    });
  }

  itemFieldInvalid(index: number, fieldName: string): boolean {
    const control = this.items.at(index).get(fieldName);
    return Boolean(control?.invalid && (control.touched || this.formError()));
  }

  itemFieldError(index: number, fieldName: string, label: string): string | null {
    const control = this.items.at(index).get(fieldName);
    if (!control?.errors || !this.itemFieldInvalid(index, fieldName)) return null;

    if (control.errors['required']) return `${label} is required`;
    if (control.errors['min']) return `${label} is too low`;
    if (control.errors['max']) return `${label} is too high`;
    if (control.errors['maxlength']) return `${label} is too long`;
    return `${label} is invalid`;
  }

  onCustomerChange(): void {
    // No-op for now — could prefill billing/shipping address from customer addresses.
  }

  // ---- data loading --------------------------------------------------------

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const customers$ = this.customerService.listCustomers({ page: 1, limit: 100, isActive: true });
    const products$ = this.productService.listProducts({ page: 1, limit: 100, isActive: true });
    const paymentTerms$ = this.customerService.getPaymentTerms();
    const quotation$: Observable<Quotation | null> = this.editingId
      ? this.quotationService.getQuotation(this.editingId)
      : new Observable((subscriber) => {
          subscriber.next(null);
          subscriber.complete();
        });

    forkJoin({
      customers: customers$,
      products: products$,
      paymentTerms: paymentTerms$,
      quotation: quotation$,
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ customers, products, paymentTerms, quotation }) => {
          this.customers.set(customers.items);
          this.products.set(products.items);
          this.paymentTerms.set(paymentTerms);
          if (quotation) {
            this.quotation.set(quotation);
            this.applyQuotationToForm(quotation);
          }
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  // ---- save & workflow -----------------------------------------------------

  saveDraft(): void {
    this.persist({ andSend: false });
  }

  saveAndSend(): void {
    this.persist({ andSend: true });
  }

  cancel(): void {
    void this.router.navigate(['/quotations']);
  }

  sendSavedQuotation(): void {
    this.runWorkflow(this.quotationService.sendQuotation(this.editingId!), 'Quotation sent');
  }

  approveQuotation(): void {
    this.runWorkflow(this.quotationService.approveQuotation(this.editingId!), 'Quotation approved');
  }

  rejectQuotation(): void {
    this.runWorkflow(this.quotationService.rejectQuotation(this.editingId!), 'Quotation rejected');
  }

  expireQuotation(): void {
    this.runWorkflow(this.quotationService.expireQuotation(this.editingId!), 'Quotation marked expired');
  }

  convertToSalesOrder(): void {
    if (this.isWorkingAction() || !this.editingId) return;
    this.isWorkingAction.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.quotationService
      .convertToSalesOrder(this.editingId, {})
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.isWorkingAction.set(false);
          if (result.salesOrder?.id) {
            void this.router.navigate(['/sales-orders', result.salesOrder.id]);
          } else {
            this.quotation.set(result.quotation);
            this.successMessage.set('Quotation converted to sales order.');
          }
        },
        error: (error: HttpErrorResponse) => {
          this.isWorkingAction.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  // ---- internals -----------------------------------------------------------

  private createItem(): FormGroup {
    return this.fb.nonNullable.group({
      productId: this.fb.control<number | null>(null),
      productNameSnapshot: ['', [Validators.required, Validators.maxLength(255)]],
      skuSnapshot: [''],
      hsnSacCode: [''],
      quantity: [1, [Validators.required, Validators.min(0.001)]],
      unit: ['PCS'],
      unitPrice: [0, [Validators.required, Validators.min(0)]],
      discountPercent: [0, [Validators.min(0), Validators.max(100)]],
      cgstRate: [0, [Validators.min(0), Validators.max(100)]],
      sgstRate: [0, [Validators.min(0), Validators.max(100)]],
      igstRate: [0, [Validators.min(0), Validators.max(100)]],
    });
  }

  private emptyItem(): ItemFormShape {
    return {
      productId: null,
      productNameSnapshot: '',
      skuSnapshot: '',
      hsnSacCode: '',
      quantity: 0,
      unit: 'PCS',
      unitPrice: 0,
      discountPercent: 0,
      cgstRate: 0,
      sgstRate: 0,
      igstRate: 0,
    };
  }

  private applyQuotationToForm(quotation: Quotation): void {
    while (this.items.length > 0) this.items.removeAt(0);
    for (const item of quotation.items) {
      const group = this.createItem();
      group.patchValue({
        productId: item.productId,
        productNameSnapshot: item.productNameSnapshot,
        skuSnapshot: item.skuSnapshot || '',
        hsnSacCode: item.hsnSacCode || '',
        quantity: item.quantity,
        unit: item.unit || 'PCS',
        unitPrice: item.unitPrice,
        discountPercent: item.discountPercent,
        cgstRate: item.cgstRate,
        sgstRate: item.sgstRate,
        igstRate: item.igstRate,
      });
      this.items.push(group);
    }
    if (this.items.length === 0) this.items.push(this.createItem());

    this.quotationForm.patchValue({
      customerId: quotation.customerId,
      quotationDate: quotation.quotationDate || todayIso(),
      validUntil: quotation.validUntil || addDaysIso(todayIso(), 30),
      paymentTermId: quotation.paymentTermId,
      assignedTo: quotation.assignedTo?.id ?? null,
      billingAddress: quotation.billingAddress || '',
      shippingAddress: quotation.shippingAddress || '',
      termsAndConditions: quotation.termsAndConditions || '',
      notes: quotation.notes || '',
    });

    if (!this.isEditable()) {
      this.quotationForm.disable({ emitEvent: false });
    }
  }

  private buildPayload(): SaveQuotationRequest {
    const value = this.quotationForm.getRawValue() as QuotationFormShape;

    const items: SaveQuotationItemRequest[] = value.items.map((item, index) => ({
      productId: item.productId || null,
      productNameSnapshot: (item.productNameSnapshot || '').trim(),
      skuSnapshot: item.skuSnapshot ? item.skuSnapshot.trim() : null,
      hsnSacCode: item.hsnSacCode ? item.hsnSacCode.trim() : null,
      quantity: Number(item.quantity || 0),
      unit: item.unit || 'PCS',
      unitPrice: Number(item.unitPrice || 0),
      discountPercent: Number(item.discountPercent || 0),
      cgstRate: Number(item.cgstRate || 0),
      sgstRate: Number(item.sgstRate || 0),
      igstRate: Number(item.igstRate || 0),
      sortOrder: index,
    }));

    return {
      customerId: Number(value.customerId),
      quotationDate: value.quotationDate,
      validUntil: value.validUntil,
      paymentTermId: value.paymentTermId || null,
      assignedTo: value.assignedTo || null,
      billingAddress: this.toNullable(value.billingAddress),
      shippingAddress: this.toNullable(value.shippingAddress),
      termsAndConditions: this.toNullable(value.termsAndConditions),
      notes: this.toNullable(value.notes),
      items,
    };
  }

  private toNullable(value: string): string | null {
    const trimmed = (value || '').trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private persist({ andSend }: { andSend: boolean }): void {
    this.formError.set(null);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.quotationForm.invalid) {
      this.quotationForm.markAllAsTouched();
      this.formError.set(this.firstValidationMessage());
      return;
    }

    const payload = this.buildPayload();
    this.isSaving.set(true);

    const save$ = this.editingId
      ? this.quotationService.updateQuotation(this.editingId, payload)
      : this.quotationService.createQuotation(payload);

    save$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        this.isSaving.set(false);
        this.quotation.set(saved);
        if (!this.editingId) {
          // Switch to edit mode for the newly created quotation, keep user on the form.
          if (andSend) {
            this.runWorkflow(this.quotationService.sendQuotation(saved.id), 'Quotation sent', saved.id);
          } else {
            void this.router.navigate(['/quotations', saved.id]);
          }
          return;
        }

        if (andSend) {
          this.runWorkflow(this.quotationService.sendQuotation(saved.id), 'Quotation sent');
        } else {
          this.successMessage.set('Quotation saved.');
          this.applyQuotationToForm(saved);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.formError.set(readHttpError(error));
      },
    });
  }

  private firstValidationMessage(): string {
    if (this.quotationForm.controls.customerId.invalid) {
      return 'Please select a customer before saving.';
    }
    if (this.quotationForm.controls.quotationDate.invalid) {
      return 'Please enter a valid quotation date.';
    }
    if (this.quotationForm.controls.validUntil.invalid) {
      return 'Please enter a valid valid-until date.';
    }

    for (let index = 0; index < this.items.length; index += 1) {
      const group = this.items.at(index);
      if (group.get('productNameSnapshot')?.invalid) {
        return `Please enter a product or service name for line ${index + 1}.`;
      }
      if (group.get('quantity')?.invalid) {
        return `Please enter a quantity greater than 0 for line ${index + 1}.`;
      }
      if (group.get('unitPrice')?.invalid) {
        return `Please enter a valid unit price for line ${index + 1}.`;
      }
      if (
        group.get('discountPercent')?.invalid ||
        group.get('cgstRate')?.invalid ||
        group.get('sgstRate')?.invalid ||
        group.get('igstRate')?.invalid
      ) {
        return `Please check discount and tax percentages for line ${index + 1}.`;
      }
    }

    return 'Please fix the highlighted fields before saving.';
  }

  private runWorkflow(request$: Observable<Quotation>, successMessage: string, navigateToId?: number): void {
    if (this.isWorkingAction()) return;
    this.isWorkingAction.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.isWorkingAction.set(false);
        this.quotation.set(updated);
        this.successMessage.set(successMessage);
        if (navigateToId) {
          void this.router.navigate(['/quotations', navigateToId]);
        } else {
          this.applyQuotationToForm(updated);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.isWorkingAction.set(false);
        this.errorMessage.set(readHttpError(error));
      },
    });
  }
}
