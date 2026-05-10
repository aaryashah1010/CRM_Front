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
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import {
  Customer,
  CustomerListFilters,
  CustomerListResponse,
  CustomerMetrics,
  CustomerSummary,
  PaymentTerm,
} from '../../models/customer.model';
import { CustomerService } from '../../services/customer.service';
import {
  buildCustomerPayload,
  creditHealth,
  customerInitials,
  formatCurrency,
  gstStatus,
  readHttpError,
} from '../../utils/customer.utils';

type GstFilter = 'all' | 'registered' | 'unregistered';
type StatusFilter = 'all' | 'active' | 'inactive';
type CustomerFormMode = 'create' | 'edit';

@Component({
  selector: 'app-customer-directory',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './customer-directory.component.html',
  styleUrl: './customer-directory.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerDirectoryComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  readonly customers = signal<ReadonlyArray<CustomerSummary>>([]);
  readonly paymentTerms = signal<ReadonlyArray<PaymentTerm>>([]);
  readonly metrics = signal<CustomerMetrics | null>(null);
  readonly selectedCustomer = signal<Customer | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<CustomerFormMode>('create');
  readonly togglingCustomerId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly gstFilter = signal<GstFilter>('all');
  readonly status = signal<StatusFilter>('all');
  readonly minCreditLimit = signal<number | null>(null);
  readonly maxCreditLimit = signal<number | null>(null);
  readonly sortBy = signal('createdAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');

  readonly pageStart = computed(() => {
    if (this.totalItems() === 0) return 0;
    return (this.page() - 1) * this.limit() + 1;
  });

  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly creditUtilization = computed(() => {
    const metrics = this.metrics();
    if (!metrics || metrics.totalCreditLimit <= 0) return 0;
    return Math.round((metrics.totalOutstanding / metrics.totalCreditLimit) * 100);
  });

  readonly customerForm = this.fb.nonNullable.group({
    customerCode: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    email: ['', [Validators.email, Validators.maxLength(255)]],
    phone: [''],
    mobile: [''],
    website: [''],
    gstNumber: [''],
    panNumber: [''],
    paymentTermId: [0],
    creditLimit: [0, [Validators.min(0)]],
    notes: [''],
    isActive: [true],
    billingAddressLine1: [''],
    billingAddressLine2: [''],
    billingCity: [''],
    billingState: [''],
    billingPincode: [''],
    billingCountry: ['India'],
    shippingAddressLine1: [''],
    shippingAddressLine2: [''],
    shippingCity: [''],
    shippingState: [''],
    shippingPincode: [''],
    shippingCountry: ['India'],
  });

  private readonly fieldLabels = {
    customerCode: 'Customer code',
    name: 'Customer name',
    email: 'Email',
    website: 'Website',
    creditLimit: 'Credit limit',
    paymentTermId: 'Payment term',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      paymentTerms: this.customerService.getPaymentTerms(),
      metrics: this.customerService.getMetrics(),
      customers: this.customerService.listCustomers(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ paymentTerms, metrics, customers }) => {
          this.paymentTerms.set(paymentTerms);
          this.metrics.set(metrics);
          this.applyCustomerList(customers);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadCustomers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.customerService
      .listCustomers(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyCustomerList(result);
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
    this.loadCustomers();
  }

  applyGstFilter(value: string): void {
    this.gstFilter.set(value === 'registered' || value === 'unregistered' ? value : 'all');
    this.page.set(1);
    this.loadCustomers();
  }

  applyStatusFilter(value: string): void {
    if (value === 'active' || value === 'inactive') this.status.set(value);
    else this.status.set('all');
    this.page.set(1);
    this.loadCustomers();
  }

  applyCreditFilters(min: string, max: string): void {
    this.minCreditLimit.set(min.trim() ? Number(min) : null);
    this.maxCreditLimit.set(max.trim() ? Number(max) : null);
    this.page.set(1);
    this.loadCustomers();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadCustomers();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadCustomers();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedCustomer.set(null);
    this.formError.set(null);
    this.customerForm.reset({
      customerCode: '',
      name: '',
      email: '',
      phone: '',
      mobile: '',
      website: '',
      gstNumber: '',
      panNumber: '',
      paymentTermId: this.paymentTerms()[0]?.id || 0,
      creditLimit: 0,
      notes: '',
      isActive: true,
      billingAddressLine1: '',
      billingAddressLine2: '',
      billingCity: '',
      billingState: '',
      billingPincode: '',
      billingCountry: 'India',
      shippingAddressLine1: '',
      shippingAddressLine2: '',
      shippingCity: '',
      shippingState: '',
      shippingPincode: '',
      shippingCountry: 'India',
    });
    this.isFormOpen.set(true);
  }

  openEditForm(customer: CustomerSummary, event?: Event): void {
    event?.stopPropagation();
    if (this.isFetching()) return;

    this.isFetching.set(true);
    this.customerService
      .getCustomer(customer.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fullCustomer) => {
          this.isFetching.set(false);
          this.formMode.set('edit');
          this.selectedCustomer.set(fullCustomer);
          this.patchForm(fullCustomer);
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
    this.selectedCustomer.set(null);
    this.formError.set(null);
  }

  saveCustomer(): void {
    this.formError.set(null);

    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.customerForm, this.fieldLabels));
      return;
    }

    this.isSaving.set(true);
    const payload = buildCustomerPayload(this.customerForm.getRawValue());
    const request = this.formMode() === 'create'
      ? this.customerService.createCustomer(payload)
      : this.customerService.updateCustomer(this.selectedCustomer()!.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  toggleActive(customer: CustomerSummary, event?: Event): void {
    event?.stopPropagation();
    if (this.togglingCustomerId() !== null) return;

    this.togglingCustomerId.set(customer.id);
    const request = customer.isActive
      ? this.customerService.deactivateCustomer(customer.id)
      : this.customerService.activateCustomer(customer.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.togglingCustomerId.set(null);
        this.refreshMetrics();
        this.loadCustomers();
      },
      error: (error: HttpErrorResponse) => {
        this.togglingCustomerId.set(null);
        this.errorMessage.set(readHttpError(error));
      },
    });
  }

  viewProfile(customerId: number): void {
    void this.router.navigate(['/customers', customerId]);
  }

  initials(customer: CustomerSummary): string {
    return customerInitials(customer.name, customer.customerCode);
  }

  formatMoney(value: number): string {
    return formatCurrency(value);
  }

  gstLabel(customer: CustomerSummary): string {
    return gstStatus(customer.gstNumber);
  }

  health(customer: CustomerSummary): string {
    return creditHealth(customer.creditLimit, customer.outstandingAmount);
  }

  agingPercent(value: number): number {
    const aging = this.metrics()?.aging;
    const total = (aging?.currentAmount || 0) + (aging?.days31To60 || 0) + (aging?.days61To90 || 0) + (aging?.days90Plus || 0);
    if (total <= 0) return 0;
    return Math.max(4, Math.round((value / total) * 100));
  }

  private patchForm(customer: Customer): void {
    const billing = customer.addresses.find((address) => address.addressType === 'billing');
    const shipping = customer.addresses.find((address) => address.addressType === 'shipping');
    this.customerForm.reset({
      customerCode: customer.customerCode,
      name: customer.name,
      email: customer.email || '',
      phone: customer.phone || '',
      mobile: customer.mobile || '',
      website: customer.website || '',
      gstNumber: customer.gstNumber || '',
      panNumber: customer.panNumber || '',
      paymentTermId: customer.paymentTerm?.id || 0,
      creditLimit: customer.creditLimit,
      notes: customer.notes || '',
      isActive: customer.isActive,
      billingAddressLine1: billing?.addressLine1 || '',
      billingAddressLine2: billing?.addressLine2 || '',
      billingCity: billing?.city || '',
      billingState: billing?.state || '',
      billingPincode: billing?.pincode || '',
      billingCountry: billing?.country || 'India',
      shippingAddressLine1: shipping?.addressLine1 || '',
      shippingAddressLine2: shipping?.addressLine2 || '',
      shippingCity: shipping?.city || '',
      shippingState: shipping?.state || '',
      shippingPincode: shipping?.pincode || '',
      shippingCountry: shipping?.country || 'India',
    });
  }

  private currentFilters(): CustomerListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      gstStatus: this.gstFilter(),
      isActive: this.status() === 'all' ? undefined : this.status() === 'active',
      minCreditLimit: this.minCreditLimit() ?? undefined,
      maxCreditLimit: this.maxCreditLimit() ?? undefined,
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }

  private applyCustomerList(result: CustomerListResponse): void {
    this.customers.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private refreshMetrics(): void {
    this.customerService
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
    this.loadCustomers();
  }
}
