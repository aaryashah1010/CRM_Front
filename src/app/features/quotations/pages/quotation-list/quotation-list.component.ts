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
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import {
  QuotationListFilters,
  QuotationListResponse,
  QuotationMetrics,
  QuotationStatus,
  QuotationSummary,
} from '../../models/quotation.model';
import { QuotationService } from '../../services/quotation.service';
import {
  formatCurrency,
  formatDateShort,
  formatDateTime,
  readHttpError,
  statusLabel,
  statusTone,
} from '../../utils/quotation.utils';

type StatusFilterValue = QuotationStatus | 'all';

@Component({
  selector: 'app-quotation-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './quotation-list.component.html',
  styleUrl: './quotation-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuotationListComponent implements OnInit {
  private readonly quotationService = inject(QuotationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  readonly quotations = signal<ReadonlyArray<QuotationSummary>>([]);
  readonly metrics = signal<QuotationMetrics | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly convertingId = signal<number | null>(null);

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

  readonly pageStart = computed(() => {
    if (this.totalItems() === 0) return 0;
    return (this.page() - 1) * this.limit() + 1;
  });

  readonly pageEnd = computed(() =>
    Math.min(this.page() * this.limit(), this.totalItems())
  );

  readonly statusTabs: ReadonlyArray<{ value: StatusFilterValue; label: string }> = [
    { value: 'all',       label: 'All Quotes' },
    { value: 'draft',     label: 'Draft' },
    { value: 'sent',      label: 'Sent' },
    { value: 'approved',  label: 'Approved' },
    { value: 'rejected',  label: 'Rejected' },
    { value: 'expired',   label: 'Expired' },
    { value: 'converted', label: 'Converted' },
  ];

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      metrics: this.quotationService.getMetrics(),
      quotations: this.quotationService.listQuotations(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ metrics, quotations }) => {
          this.metrics.set(metrics);
          this.applyList(quotations);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadQuotations(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.quotationService
      .listQuotations(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyList(result);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  refreshMetrics(): void {
    this.quotationService
      .getMetrics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (metrics) => this.metrics.set(metrics),
        error: () => undefined,
      });
  }

  applySearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(1);
    this.loadQuotations();
  }

  applyStatus(value: StatusFilterValue): void {
    this.status.set(value);
    this.page.set(1);
    this.loadQuotations();
  }

  applyFromDate(value: string): void {
    this.fromDate.set(value || null);
    this.page.set(1);
    this.loadQuotations();
  }

  applyToDate(value: string): void {
    this.toDate.set(value || null);
    this.page.set(1);
    this.loadQuotations();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadQuotations();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadQuotations();
  }

  openQuotation(id: number): void {
    void this.router.navigate(['/quotations', id]);
  }

  createNew(): void {
    void this.router.navigate(['/quotations', 'new']);
  }

  convertToSalesOrder(quote: QuotationSummary, event: Event): void {
    event.stopPropagation();
    if (this.convertingId() !== null || quote.status !== 'approved') return;

    this.convertingId.set(quote.id);
    this.quotationService
      .convertToSalesOrder(quote.id, {})
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.convertingId.set(null);
          this.refreshMetrics();
          this.loadQuotations();
          if (result.salesOrder?.id) {
            void this.router.navigate(['/sales-orders', result.salesOrder.id]);
          }
        },
        error: (error: HttpErrorResponse) => {
          this.convertingId.set(null);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  formatCurrency = formatCurrency;
  formatDate = formatDateShort;
  formatDateTime = formatDateTime;
  statusLabel = statusLabel;
  statusTone = statusTone;

  private currentFilters(): QuotationListFilters {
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

  private applyList(result: QuotationListResponse): void {
    this.quotations.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }
}
