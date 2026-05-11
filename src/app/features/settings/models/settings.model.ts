export interface SettingsActor {
  id: number;
  fullName: string;
  username: string;
  email: string | null;
}

export interface SettingsAudit {
  updatedAt: string | null;
  updatedBy: SettingsActor | null;
}

export interface CompanyProfile extends SettingsAudit {
  legalName: string;
  gstin: string;
  registeredAddress: string;
  email: string;
  phone: string;
  website: string;
  logoUrl: string;
}

export interface SettingsTaxRateRef {
  id: number;
  name: string;
  rate: number;
}

export interface SettingsPaymentTermRef {
  id: number;
  name: string;
  days: number;
}

export interface FinancialConfig extends SettingsAudit {
  primaryCurrency: string;
  fiscalYearStartMonth: number;
  fiscalYearStartLabel: string;
  defaultTaxRateId: number | null;
  defaultTaxRate: SettingsTaxRateRef | null;
  defaultPaymentTermId: number | null;
  defaultPaymentTerm: SettingsPaymentTermRef | null;
}

export interface InvoiceConfig extends SettingsAudit {
  prefix: string;
  nextNumber: number;
  padding: number;
  previewNumber: string;
}

export interface CurrencyOption {
  code: string;
  label: string;
}

export interface FiscalYearMonthOption {
  month: number;
  label: string;
}

export interface SettingsOptions {
  taxRates: SettingsTaxRateRef[];
  paymentTerms: SettingsPaymentTermRef[];
  fiscalYearMonths: FiscalYearMonthOption[];
  currencies: CurrencyOption[];
}

export interface SettingsState {
  company: CompanyProfile;
  financial: FinancialConfig;
  invoice: InvoiceConfig;
  options: SettingsOptions;
}

export interface CompanyProfilePayload {
  legalName: string;
  gstin: string;
  registeredAddress: string;
  email: string;
  phone: string;
  website: string;
  logoUrl: string;
}

export interface FinancialConfigPayload {
  primaryCurrency: string;
  fiscalYearStartMonth: number;
  defaultTaxRateId: number | null;
  defaultPaymentTermId: number | null;
}

export interface InvoiceConfigPayload {
  prefix: string;
  nextNumber: number;
  padding: number;
}

export type SettingsCategoryId = 'company' | 'financial' | 'invoice';
