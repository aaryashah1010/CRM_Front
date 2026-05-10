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
  SalesOrderListFilters,
  SalesOrderListResponse,
  SalesOrderMetrics,
  SalesOrderStatus,
  SalesOrderSummary,
} from '../../models/sales-order.model';
import { SalesOrderService } from '../../services/sales-order.service';
import {
  customerInitials,
  formatCurrency,
  formatDateShort,
  readHttpError,
  statusLabel,
  statusTone,
} from '../../utils/sales-order.utils';

type StatusFilterValue = SalesOrderStatus | 'all';

@Component({
  selector: 'app-sales-order-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sales-order-list.component.html',
  styleUrl: './sales-order-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesOrderListComponent implements OnInit {
  private readonly salesOrderService = inject(SalesOrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  readonly orders = signal<ReadonlyArray<SalesOrderSummary>>([]);
  readonly metrics = signal<SalesOrderMetrics | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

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

  readonly statusOptions: ReadonlyArray<{ value: StatusFilterValue; label: string }> = [
    { value: 'all', label: 'All statuses' },
    { value: 'draft', label: 'Draft' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'partially_dispatched', label: 'Partially Dispatched' },
    { value: 'dispatched', label: 'Dispatched' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      metrics: this.salesOrderService.getMetrics(),
      orders: this.salesOrderService.listSalesOrders(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ metrics, orders }) => {
          this.metrics.set(metrics);
          this.applyOrderList(orders);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.salesOrderService
      .listSalesOrders(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyOrderList(result);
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
    this.loadOrders();
  }

  applyStatusFilter(value: string): void {
    const next = (value as StatusFilterValue) || 'all';
    this.status.set(next);
    this.page.set(1);
    this.loadOrders();
  }

  applyFromDate(value: string): void {
    this.fromDate.set(value || null);
    this.page.set(1);
    this.loadOrders();
  }

  applyToDate(value: string): void {
    this.toDate.set(value || null);
    this.page.set(1);
    this.loadOrders();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadOrders();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadOrders();
  }

  viewOrder(orderId: number): void {
    void this.router.navigate(['/sales-orders', orderId]);
  }

  initials(order: SalesOrderSummary): string {
    return customerInitials(order.customer?.name || 'Customer', order.orderNumber);
  }

  formatCurrency = formatCurrency;
  formatDate = formatDateShort;
  statusLabel = statusLabel;
  statusTone = statusTone;

  private currentFilters(): SalesOrderListFilters {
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

  private applyOrderList(result: SalesOrderListResponse): void {
    this.orders.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }
}
