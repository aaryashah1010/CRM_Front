import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import { Customer, CustomerAddress, CustomerLedger, CustomerLedgerLine, PaymentTerm } from '../../models/customer.model';
import { CustomerService } from '../../services/customer.service';
import {
  addressLines,
  buildCustomerPayload,
  customerInitials,
  displayValue,
  formatCurrency,
  formatCustomerDate,
  gstStatus,
  readHttpError,
} from '../../utils/customer.utils';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './customer-profile.component.html',
  styleUrl: './customer-profile.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomerProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly customerService = inject(CustomerService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly customerId = Number(this.route.snapshot.paramMap.get('customerId'));

  readonly customer = signal<Customer | null>(null);
  readonly customerLedger = signal<CustomerLedger | null>(null);
  readonly paymentTerms = signal<ReadonlyArray<PaymentTerm>>([]);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFormOpen = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);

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
    if (!Number.isInteger(this.customerId) || this.customerId <= 0) {
      this.errorMessage.set('Invalid customer profile route.');
      return;
    }
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      paymentTerms: this.customerService.getPaymentTerms(),
      customer: this.customerService.getCustomer(this.customerId),
      ledger: this.customerService.getCustomerLedger(this.customerId),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ paymentTerms, customer, ledger }) => {
          this.paymentTerms.set(paymentTerms);
          this.customer.set(customer);
          this.customerLedger.set(ledger);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  backToDirectory(): void {
    void this.router.navigate(['/customers']);
  }

  openEditForm(): void {
    const customer = this.customer();
    if (!customer) return;
    this.formError.set(null);
    this.patchForm(customer);
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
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
    this.customerService
      .updateCustomer(this.customerId, buildCustomerPayload(this.customerForm.getRawValue()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (customer) => {
          this.customer.set(customer);
          this.isSaving.set(false);
          this.closeForm();
        },
        error: (error: HttpErrorResponse) => {
          this.formError.set(readHttpError(error));
          this.isSaving.set(false);
        },
      });
  }

  toggleActive(): void {
    const customer = this.customer();
    if (!customer || this.isSaving()) return;

    this.isSaving.set(true);
    const request = customer.isActive
      ? this.customerService.deactivateCustomer(customer.id)
      : this.customerService.activateCustomer(customer.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updatedCustomer) => {
        this.customer.set(updatedCustomer);
        this.isSaving.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  initials(customer: Customer): string {
    return customerInitials(customer.name, customer.customerCode);
  }

  formatMoney(value: number): string {
    return formatCurrency(value);
  }

  formatDate(value: string | null): string {
    return formatCustomerDate(value);
  }

  display(value: string | number | null | undefined): string {
    return displayValue(value);
  }

  gstLabel(customer: Customer): string {
    return gstStatus(customer.gstNumber);
  }

  ledgerTypeLabel(entry: CustomerLedgerLine): string {
    return entry.referenceType === 'invoice' ? 'Invoice' : 'Receipt';
  }

  billingAddress(customer: Customer): CustomerAddress | undefined {
    return customer.addresses.find((address) => address.addressType === 'billing');
  }

  shippingAddress(customer: Customer): CustomerAddress | undefined {
    return customer.addresses.find((address) => address.addressType === 'shipping');
  }

  lines(address: CustomerAddress | undefined): string[] {
    return addressLines(address);
  }

  collectionRate(customer: Customer): number {
    if (customer.totalSales <= 0) return 0;
    return Math.round((customer.totalReceipts / customer.totalSales) * 100);
  }

  private patchForm(customer: Customer): void {
    const billing = this.billingAddress(customer);
    const shipping = this.shippingAddress(customer);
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
}
