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
import { FormsModule } from '@angular/forms';

import {
  CompanyProfile,
  CompanyProfilePayload,
  FinancialConfig,
  FinancialConfigPayload,
  InvoiceConfig,
  InvoiceConfigPayload,
  SettingsCategoryId,
  SettingsState,
} from '../../models/settings.model';
import { SettingsService } from '../../services/settings.service';

interface CategoryNavItem {
  readonly id: SettingsCategoryId;
  readonly label: string;
  readonly icon: string;
  readonly description: string;
}

@Component({
  selector: 'app-settings-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings-page.component.html',
  styleUrl: './settings-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPageComponent implements OnInit {
  private readonly settingsService = inject(SettingsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly settings = signal<SettingsState | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly activeCategory = signal<SettingsCategoryId>('company');

  readonly companyForm = signal<CompanyProfilePayload>(this.emptyCompany());
  readonly financialForm = signal<FinancialConfigPayload>(this.emptyFinancial());
  readonly invoiceForm = signal<InvoiceConfigPayload>(this.emptyInvoice());

  readonly companyDirty = signal(false);
  readonly financialDirty = signal(false);
  readonly invoiceDirty = signal(false);

  readonly savingCompany = signal(false);
  readonly savingFinancial = signal(false);
  readonly savingInvoice = signal(false);

  readonly categories: ReadonlyArray<CategoryNavItem> = [
    { id: 'company',   label: 'Company Profile',     icon: 'business',                description: 'Corporate identity & tax info' },
    { id: 'financial', label: 'Financial Settings',  icon: 'account_balance_wallet', description: 'Currency, fiscal year, defaults' },
    { id: 'invoice',   label: 'Invoice Configuration', icon: 'description',          description: 'Numbering, prefix and padding' },
  ];

  readonly invoicePreview = computed(() => {
    const form = this.invoiceForm();
    const padded = String(form.nextNumber || 1).padStart(form.padding || 5, '0');
    return `${form.prefix || ''}${padded}`;
  });

  readonly companyAudit = computed(() => this.settings()?.company.updatedAt ? this.formatAudit(this.settings()!.company) : null);
  readonly financialAudit = computed(() => this.settings()?.financial.updatedAt ? this.formatAudit(this.settings()!.financial) : null);
  readonly invoiceAudit = computed(() => this.settings()?.invoice.updatedAt ? this.formatAudit(this.settings()!.invoice) : null);

  ngOnInit(): void {
    this.loadSettings();
  }

  setCategory(id: SettingsCategoryId): void {
    this.activeCategory.set(id);
  }

  refresh(): void {
    this.loadSettings();
  }

  // --- Company ---
  updateCompanyField<K extends keyof CompanyProfilePayload>(key: K, value: CompanyProfilePayload[K]): void {
    this.companyForm.update((form) => ({ ...form, [key]: value }));
    this.companyDirty.set(true);
    this.successMessage.set(null);
  }

  discardCompany(): void {
    const data = this.settings();
    if (data) {
      this.companyForm.set(this.companyToPayload(data.company));
      this.companyDirty.set(false);
    }
  }

  saveCompany(): void {
    const payload = this.companyForm();
    if (!payload.legalName?.trim()) {
      this.errorMessage.set('Legal business name is required.');
      return;
    }

    this.savingCompany.set(true);
    this.errorMessage.set(null);

    this.settingsService
      .updateCompany(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (company) => {
          this.savingCompany.set(false);
          this.companyDirty.set(false);
          this.successMessage.set('Company profile saved.');
          this.applyCompany(company);
        },
        error: (error: HttpErrorResponse) => {
          this.savingCompany.set(false);
          this.errorMessage.set(this.extractErrorMessage(error));
        },
      });
  }

  // --- Financial ---
  updateFinancialField<K extends keyof FinancialConfigPayload>(key: K, value: FinancialConfigPayload[K]): void {
    this.financialForm.update((form) => ({ ...form, [key]: value }));
    this.financialDirty.set(true);
    this.successMessage.set(null);
  }

  parseOptionalNumber(value: string): number | null {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return null;
    return Math.trunc(num);
  }

  discardFinancial(): void {
    const data = this.settings();
    if (data) {
      this.financialForm.set(this.financialToPayload(data.financial));
      this.financialDirty.set(false);
    }
  }

  saveFinancial(): void {
    this.savingFinancial.set(true);
    this.errorMessage.set(null);

    this.settingsService
      .updateFinancial(this.financialForm())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (financial) => {
          this.savingFinancial.set(false);
          this.financialDirty.set(false);
          this.successMessage.set('Financial settings saved.');
          this.applyFinancial(financial);
        },
        error: (error: HttpErrorResponse) => {
          this.savingFinancial.set(false);
          this.errorMessage.set(this.extractErrorMessage(error));
        },
      });
  }

  // --- Invoice ---
  updateInvoiceField<K extends keyof InvoiceConfigPayload>(key: K, value: InvoiceConfigPayload[K]): void {
    this.invoiceForm.update((form) => ({ ...form, [key]: value }));
    this.invoiceDirty.set(true);
    this.successMessage.set(null);
  }

  discardInvoice(): void {
    const data = this.settings();
    if (data) {
      this.invoiceForm.set(this.invoiceToPayload(data.invoice));
      this.invoiceDirty.set(false);
    }
  }

  saveInvoice(): void {
    const form = this.invoiceForm();
    if (!form.prefix?.trim()) {
      this.errorMessage.set('Invoice prefix is required.');
      return;
    }
    if (!Number.isFinite(form.nextNumber) || form.nextNumber < 1) {
      this.errorMessage.set('Next number must be a positive integer.');
      return;
    }
    if (form.padding < 3 || form.padding > 10) {
      this.errorMessage.set('Padding must be between 3 and 10 digits.');
      return;
    }

    this.savingInvoice.set(true);
    this.errorMessage.set(null);

    this.settingsService
      .updateInvoice(form)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (invoice) => {
          this.savingInvoice.set(false);
          this.invoiceDirty.set(false);
          this.successMessage.set('Invoice configuration saved.');
          this.applyInvoice(invoice);
        },
        error: (error: HttpErrorResponse) => {
          this.savingInvoice.set(false);
          this.errorMessage.set(this.extractErrorMessage(error));
        },
      });
  }

  dismissSuccess(): void { this.successMessage.set(null); }
  dismissError(): void { this.errorMessage.set(null); }

  private loadSettings(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.settingsService
      .getSettings()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.settings.set(data);
          this.companyForm.set(this.companyToPayload(data.company));
          this.financialForm.set(this.financialToPayload(data.financial));
          this.invoiceForm.set(this.invoiceToPayload(data.invoice));
          this.companyDirty.set(false);
          this.financialDirty.set(false);
          this.invoiceDirty.set(false);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(this.extractErrorMessage(error));
        },
      });
  }

  private applyCompany(company: CompanyProfile): void {
    this.settings.update((state) => state ? { ...state, company } : state);
    this.companyForm.set(this.companyToPayload(company));
  }

  private applyFinancial(financial: FinancialConfig): void {
    this.settings.update((state) => state ? { ...state, financial } : state);
    this.financialForm.set(this.financialToPayload(financial));
  }

  private applyInvoice(invoice: InvoiceConfig): void {
    this.settings.update((state) => state ? { ...state, invoice } : state);
    this.invoiceForm.set(this.invoiceToPayload(invoice));
  }

  private companyToPayload(company: CompanyProfile): CompanyProfilePayload {
    return {
      legalName: company.legalName,
      gstin: company.gstin,
      registeredAddress: company.registeredAddress,
      email: company.email,
      phone: company.phone,
      website: company.website,
      logoUrl: company.logoUrl,
    };
  }

  private financialToPayload(financial: FinancialConfig): FinancialConfigPayload {
    return {
      primaryCurrency: financial.primaryCurrency,
      fiscalYearStartMonth: financial.fiscalYearStartMonth,
      defaultTaxRateId: financial.defaultTaxRateId,
      defaultPaymentTermId: financial.defaultPaymentTermId,
    };
  }

  private invoiceToPayload(invoice: InvoiceConfig): InvoiceConfigPayload {
    return {
      prefix: invoice.prefix,
      nextNumber: invoice.nextNumber,
      padding: invoice.padding,
    };
  }

  private emptyCompany(): CompanyProfilePayload {
    return { legalName: '', gstin: '', registeredAddress: '', email: '', phone: '', website: '', logoUrl: '' };
  }

  private emptyFinancial(): FinancialConfigPayload {
    return { primaryCurrency: 'INR', fiscalYearStartMonth: 4, defaultTaxRateId: null, defaultPaymentTermId: null };
  }

  private emptyInvoice(): InvoiceConfigPayload {
    return { prefix: 'INV-', nextNumber: 1, padding: 5 };
  }

  private formatAudit(entry: { updatedAt: string | null; updatedBy: { fullName: string; email: string | null } | null }): string {
    if (!entry.updatedAt) return '';
    const when = new Date(entry.updatedAt);
    const stamp = Number.isNaN(when.getTime()) ? entry.updatedAt : when.toLocaleString();
    const actor = entry.updatedBy?.fullName || entry.updatedBy?.email || 'system';
    return `Last saved ${stamp} by ${actor}`;
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Cannot reach the API server. Check that the backend is running.';
    if (error.status === 401) return 'Your session has expired. Please sign in again.';
    if (error.status === 403) return 'You do not have permission to manage settings.';
    const payload = error.error as { message?: string; error?: { details?: Array<{ message?: string }> } } | undefined;
    const fieldError = payload?.error?.details?.[0]?.message;
    return fieldError || payload?.message || 'Unable to save settings. Please try again.';
  }
}
