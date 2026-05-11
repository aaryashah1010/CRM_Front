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
  ReportFilters,
  ReportOverview,
  ReportQuarterlyPoint,
  ReportSalesByCustomerItem,
  ReportStockStatus,
  ReportTopProduct,
} from '../../models/report.model';
import { ReportService } from '../../services/report.service';

interface DateRangePreset {
  readonly id: 'last_30' | 'last_90' | 'this_quarter' | 'this_fiscal_year' | 'custom';
  readonly label: string;
}

@Component({
  selector: 'app-reports-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reports-page.component.html',
  styleUrl: './reports-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPageComponent implements OnInit {
  private readonly reportService = inject(ReportService);
  private readonly destroyRef = inject(DestroyRef);

  readonly overview = signal<ReportOverview | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly fromDate = signal<string>('');
  readonly toDate = signal<string>('');
  readonly presetId = signal<DateRangePreset['id']>('last_90');

  readonly presets: ReadonlyArray<DateRangePreset> = [
    { id: 'last_30', label: 'Last 30 Days' },
    { id: 'last_90', label: 'Last 90 Days' },
    { id: 'this_quarter', label: 'This Quarter' },
    { id: 'this_fiscal_year', label: 'This Fiscal Year' },
    { id: 'custom', label: 'Custom Range' },
  ];

  readonly chartBars = computed(() => {
    const data = this.overview();
    if (!data) return [] as ReadonlyArray<{
      point: ReportQuarterlyPoint;
      revenueHeight: number;
      expenseHeight: number;
    }>;

    const peak = Math.max(
      data.financial.quarterly.peakRevenue,
      data.financial.quarterly.peakExpense,
      1
    );

    return data.financial.quarterly.points.map((point) => ({
      point,
      revenueHeight: Math.max(4, Math.round((point.revenue / peak) * 100)),
      expenseHeight: Math.max(4, Math.round((point.expense / peak) * 100)),
    }));
  });

  readonly fiscalYearStartLabel = computed(() => {
    const data = this.overview();
    if (!data) return '';
    return data.financial.range.fromDate;
  });

  ngOnInit(): void {
    const { fromDate, toDate } = this.computeDatesForPreset('last_90');
    this.fromDate.set(fromDate);
    this.toDate.set(toDate);
    this.loadOverview();
  }

  applyPreset(presetId: DateRangePreset['id']): void {
    this.presetId.set(presetId);
    if (presetId === 'custom') return;
    const { fromDate, toDate } = this.computeDatesForPreset(presetId);
    this.fromDate.set(fromDate);
    this.toDate.set(toDate);
    this.loadOverview();
  }

  onFromDateChange(value: string): void {
    this.fromDate.set(value);
    this.presetId.set('custom');
  }

  onToDateChange(value: string): void {
    this.toDate.set(value);
    this.presetId.set('custom');
  }

  applyCustomRange(): void {
    this.loadOverview();
  }

  refresh(): void {
    this.loadOverview();
  }

  stockBadgeLabel(status: ReportStockStatus): string {
    switch (status) {
      case 'in_stock': return 'IN STOCK';
      case 'low_stock': return 'LOW STOCK';
      case 'out_of_stock': return 'OUT OF STOCK';
      default: return status;
    }
  }

  exportCsv(): void {
    const data = this.overview();
    if (!data) return;

    const rows: string[][] = [];
    rows.push(['Section', 'Metric', 'Value']);
    rows.push(['Range', 'From', data.range.fromDate]);
    rows.push(['Range', 'To', data.range.toDate]);
    rows.push(['Financial', 'Total Revenue', data.financial.totals.totalRevenue.toString()]);
    rows.push(['Financial', 'Total Expense', data.financial.totals.totalExpense.toString()]);
    rows.push(['Financial', 'Net Profit', data.financial.totals.netProfit.toString()]);
    rows.push(['Financial', 'Gross Profit Margin %', data.financial.totals.grossProfitMargin.toString()]);
    rows.push(['GST', 'Input Tax Credit', data.gst.inputTaxCredit.toString()]);
    rows.push(['GST', 'Output Liability', data.gst.outputLiability.toString()]);
    rows.push(['GST', 'Net Tax Payable', data.gst.netTaxPayable.toString()]);
    rows.push(['Inventory', 'Stock Valuation', data.inventory.stockValuation.toString()]);
    rows.push(['Inventory', 'Turnover Rate', data.inventory.turnoverRate.toString()]);
    rows.push(['Inventory', 'Low Stock Items', data.inventory.lowStockItems.toString()]);
    rows.push(['Inventory', 'Out of Stock Items', data.inventory.outOfStockItems.toString()]);

    rows.push([]);
    rows.push(['Top Products']);
    rows.push(['SKU', 'Name', 'Units Sold', 'Revenue', 'Stock Status']);
    for (const p of data.topProducts.items) {
      rows.push([p.sku, p.name, p.unitsSold.toString(), p.revenue.toString(), p.stockStatus]);
    }

    rows.push([]);
    rows.push(['Sales by Customer']);
    rows.push(['Code', 'Name', 'Invoices', 'Revenue', 'Share %']);
    for (const c of data.salesByCustomer.items) {
      rows.push([c.customerCode, c.name, c.invoiceCount.toString(), c.revenue.toString(), c.sharePercent.toString()]);
    }

    this.downloadCsv(`report-${data.range.fromDate}-to-${data.range.toDate}.csv`, rows);
  }

  trackQuarter(_idx: number, item: { point: ReportQuarterlyPoint }): string {
    return item.point.quarterStart;
  }

  trackProduct(_idx: number, item: ReportTopProduct): number {
    return item.id;
  }

  trackCustomer(_idx: number, item: ReportSalesByCustomerItem): number {
    return item.id;
  }

  private loadOverview(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    const filters: ReportFilters = {
      fromDate: this.fromDate() || undefined,
      toDate: this.toDate() || undefined,
      topProductsLimit: 5,
      topCustomersLimit: 5,
    };

    this.reportService
      .getOverview(filters)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.overview.set(data);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(this.extractErrorMessage(error));
        },
      });
  }

  private computeDatesForPreset(presetId: DateRangePreset['id']): { fromDate: string; toDate: string } {
    const today = new Date();
    const toDate = this.toIso(today);

    switch (presetId) {
      case 'last_30': {
        const from = new Date(today);
        from.setDate(from.getDate() - 30);
        return { fromDate: this.toIso(from), toDate };
      }
      case 'last_90': {
        const from = new Date(today);
        from.setDate(from.getDate() - 90);
        return { fromDate: this.toIso(from), toDate };
      }
      case 'this_quarter': {
        const month = today.getMonth();
        const quarterStartMonth = Math.floor(month / 3) * 3;
        const from = new Date(today.getFullYear(), quarterStartMonth, 1);
        return { fromDate: this.toIso(from), toDate };
      }
      case 'this_fiscal_year': {
        const year = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
        const from = new Date(year, 3, 1);
        return { fromDate: this.toIso(from), toDate };
      }
      default:
        return { fromDate: this.fromDate(), toDate: this.toDate() };
    }
  }

  private toIso(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  private downloadCsv(filename: string, rows: string[][]): void {
    const csv = rows
      .map((row) => row.map((cell) => this.escapeCsv(cell ?? '')).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  private escapeCsv(value: string): string {
    if (value == null) return '';
    const needsQuoting = /[",\n\r]/.test(value);
    const escaped = value.replace(/"/g, '""');
    return needsQuoting ? `"${escaped}"` : escaped;
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Cannot reach the API server. Check that the backend is running.';
    if (error.status === 401) return 'Your session has expired. Please sign in again.';
    if (error.status === 403) return 'You do not have permission to view reports.';
    const payload = error.error as { message?: string } | undefined;
    return payload?.message || 'Unable to load report data. Please try again.';
  }
}
