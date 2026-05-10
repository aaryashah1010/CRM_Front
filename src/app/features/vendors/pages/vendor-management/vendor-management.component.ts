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
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import {
  PaymentTerm,
  Vendor,
  VendorLedger,
  VendorLedgerLine,
  VendorListFilters,
  VendorListResponse,
  VendorMetrics,
  VendorSummary,
} from '../../models/vendor.model';
import { VendorService } from '../../services/vendor.service';
import {
  buildVendorPayload,
  displayValue,
  formatCurrency,
  formatVendorDate,
  gstStatus,
  maskBankAccount,
  readHttpError,
  vendorInitials,
} from '../../utils/vendor.utils';

type GstFilter = 'all' | 'registered' | 'unregistered';
type StatusFilter = 'all' | 'active' | 'inactive';
type VendorFormMode = 'create' | 'edit';

@Component({
  selector: 'app-vendor-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './vendor-management.component.html',
  styleUrl: './vendor-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VendorManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly vendorService = inject(VendorService);
  private readonly destroyRef = inject(DestroyRef);

  readonly vendors = signal<ReadonlyArray<VendorSummary>>([]);
  readonly paymentTerms = signal<ReadonlyArray<PaymentTerm>>([]);
  readonly metrics = signal<VendorMetrics | null>(null);
  readonly selectedVendor = signal<Vendor | null>(null);
  readonly expandedVendor = signal<Vendor | null>(null);
  readonly expandedVendorLedger = signal<VendorLedger | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<VendorFormMode>('create');
  readonly togglingVendorId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly gstFilter = signal<GstFilter>('all');
  readonly status = signal<StatusFilter>('all');
  readonly sortBy = signal('createdAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');

  readonly pageStart = computed(() => {
    if (this.totalItems() === 0) return 0;
    return (this.page() - 1) * this.limit() + 1;
  });

  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly healthPercent = computed(() => {
    const metrics = this.metrics();
    if (!metrics || metrics.totalProcurement <= 0) return 0;
    return Math.min(100, Math.round((metrics.totalPaid / metrics.totalProcurement) * 100));
  });

  readonly vendorForm = this.fb.nonNullable.group({
    vendorCode: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    email: ['', [Validators.email, Validators.maxLength(255)]],
    phone: [''],
    mobile: [''],
    website: [''],
    gstNumber: [''],
    panNumber: [''],
    paymentTermId: [0],
    addressLine1: [''],
    addressLine2: [''],
    city: [''],
    state: [''],
    pincode: [''],
    country: ['India'],
    bankName: [''],
    bankAccountNumber: [''],
    bankIfscCode: [''],
    bankBranch: [''],
    notes: [''],
    isActive: [true],
  });

  private readonly fieldLabels = {
    vendorCode: 'Vendor code',
    name: 'Vendor name',
    email: 'Email',
    website: 'Website',
    paymentTermId: 'Payment term',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      paymentTerms: this.vendorService.getPaymentTerms(),
      metrics: this.vendorService.getMetrics(),
      vendors: this.vendorService.listVendors(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ paymentTerms, metrics, vendors }) => {
          this.paymentTerms.set(paymentTerms);
          this.metrics.set(metrics);
          this.applyVendorList(vendors);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadVendors(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.vendorService
      .listVendors(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyVendorList(result);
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
    this.loadVendors();
  }

  applyGstFilter(value: string): void {
    this.gstFilter.set(value === 'registered' || value === 'unregistered' ? value : 'all');
    this.page.set(1);
    this.loadVendors();
  }

  applyStatusFilter(value: string): void {
    this.status.set(value === 'active' || value === 'inactive' ? value : 'all');
    this.page.set(1);
    this.loadVendors();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadVendors();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadVendors();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedVendor.set(null);
    this.formError.set(null);
    this.vendorForm.reset({
      vendorCode: '',
      name: '',
      email: '',
      phone: '',
      mobile: '',
      website: '',
      gstNumber: '',
      panNumber: '',
      paymentTermId: this.paymentTerms()[0]?.id || 0,
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',
      bankName: '',
      bankAccountNumber: '',
      bankIfscCode: '',
      bankBranch: '',
      notes: '',
      isActive: true,
    });
    this.isFormOpen.set(true);
  }

  openEditForm(vendor: VendorSummary, event?: Event): void {
    event?.stopPropagation();
    this.fetchVendor(vendor.id, (fullVendor) => {
      this.formMode.set('edit');
      this.selectedVendor.set(fullVendor);
      this.patchForm(fullVendor);
      this.isFormOpen.set(true);
    });
  }

  openDetails(vendor: VendorSummary): void {
    if (this.isFetching()) return;
    this.isFetching.set(true);
    this.errorMessage.set(null);
    forkJoin({
      vendor: this.vendorService.getVendor(vendor.id),
      ledger: this.vendorService.getVendorLedger(vendor.id),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ vendor: fullVendor, ledger }) => {
          this.expandedVendor.set(fullVendor);
          this.expandedVendorLedger.set(ledger);
          this.isFetching.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  closeDetails(): void {
    this.expandedVendor.set(null);
    this.expandedVendorLedger.set(null);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.selectedVendor.set(null);
    this.formError.set(null);
  }

  saveVendor(): void {
    this.formError.set(null);
    if (this.vendorForm.invalid) {
      this.vendorForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.vendorForm, this.fieldLabels));
      return;
    }

    this.isSaving.set(true);
    const payload = buildVendorPayload(this.vendorForm.getRawValue());
    const request = this.formMode() === 'create'
      ? this.vendorService.createVendor(payload)
      : this.vendorService.updateVendor(this.selectedVendor()!.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  toggleActive(vendor: VendorSummary, event?: Event): void {
    event?.stopPropagation();
    if (this.togglingVendorId() !== null) return;
    this.togglingVendorId.set(vendor.id);
    const request = vendor.isActive
      ? this.vendorService.deactivateVendor(vendor.id)
      : this.vendorService.activateVendor(vendor.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.togglingVendorId.set(null);
        this.refreshMetrics();
        this.loadVendors();
      },
      error: (error: HttpErrorResponse) => {
        this.togglingVendorId.set(null);
        this.errorMessage.set(readHttpError(error));
      },
    });
  }

  initials(vendor: VendorSummary): string {
    return vendorInitials(vendor.name, vendor.vendorCode);
  }

  formatMoney(value: number): string {
    return formatCurrency(value);
  }

  formatDate(value: string | null): string {
    return formatVendorDate(value);
  }

  display(value: string | number | null | undefined): string {
    return displayValue(value);
  }

  gstLabel(vendor: VendorSummary): string {
    return gstStatus(vendor.gstNumber);
  }

  maskAccount(value: string | null): string {
    return maskBankAccount(value);
  }

  ledgerTypeLabel(entry: VendorLedgerLine): string {
    return entry.referenceType === 'inward' ? 'GRN / Inward' : 'Payment';
  }

  topVendorPercent(value: number): number {
    const top = this.metrics()?.topVendors?.[0]?.totalProcurement || 0;
    if (top <= 0) return 0;
    return Math.max(5, Math.round((value / top) * 100));
  }

  private fetchVendor(vendorId: number, onSuccess: (vendor: Vendor) => void): void {
    if (this.isFetching()) return;
    this.isFetching.set(true);
    this.vendorService
      .getVendor(vendorId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (vendor) => {
          this.isFetching.set(false);
          onSuccess(vendor);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  private patchForm(vendor: Vendor): void {
    this.vendorForm.reset({
      vendorCode: vendor.vendorCode,
      name: vendor.name,
      email: vendor.email || '',
      phone: vendor.phone || '',
      mobile: vendor.mobile || '',
      website: vendor.website || '',
      gstNumber: vendor.gstNumber || '',
      panNumber: vendor.panNumber || '',
      paymentTermId: vendor.paymentTerm?.id || 0,
      addressLine1: vendor.addressLine1 || '',
      addressLine2: vendor.addressLine2 || '',
      city: vendor.city || '',
      state: vendor.state || '',
      pincode: vendor.pincode || '',
      country: vendor.country || 'India',
      bankName: vendor.bankName || '',
      bankAccountNumber: vendor.bankAccountNumber || '',
      bankIfscCode: vendor.bankIfscCode || '',
      bankBranch: vendor.bankBranch || '',
      notes: vendor.notes || '',
      isActive: vendor.isActive,
    });
  }

  private currentFilters(): VendorListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      gstStatus: this.gstFilter(),
      isActive: this.status() === 'all' ? undefined : this.status() === 'active',
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }

  private applyVendorList(result: VendorListResponse): void {
    this.vendors.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private refreshMetrics(): void {
    this.vendorService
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
    this.loadVendors();
  }
}
