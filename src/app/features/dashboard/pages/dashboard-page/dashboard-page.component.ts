import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  DashboardData,
  DashboardRecentActivity,
  DashboardStatusCounts,
  DashboardStockMovement,
  DashboardTrendPoint,
} from '../../models/dashboard.model';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPageComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly destroyRef = inject(DestroyRef);

  readonly dashboard = signal<DashboardData | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);

  readonly maxTrendAmount = computed(() => {
    const data = this.dashboard();
    if (!data) return 0;
    const amounts = [
      ...data.sales.monthlySalesTrend.map((point) => point.amount),
      ...data.purchases.monthlyPurchaseTrend.map((point) => point.amount),
    ];
    return amounts.reduce((max, amount) => Math.max(max, amount), 0);
  });

  readonly highAlertCount = computed(() =>
    (this.dashboard()?.alerts ?? []).filter((alert) => alert.severity === 'high').length
  );

  ngOnInit(): void {
    this.loadDashboard();
  }

  refresh(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.dashboardService
      .getDashboard()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.dashboard.set(data);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(this.extractErrorMessage(error));
        },
      });
  }

  statusEntries(counts: DashboardStatusCounts): Array<{ status: string; count: number }> {
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }

  trendWidth(point: DashboardTrendPoint): number {
    const max = this.maxTrendAmount();
    if (max <= 0) return 0;
    return Math.max(4, Math.round((point.amount / max) * 100));
  }

  movementQuantity(movement: DashboardStockMovement): number {
    return movement.quantityIn > 0 ? movement.quantityIn : -movement.quantityOut;
  }

  activityIcon(activity: DashboardRecentActivity): string {
    const icons: Record<string, string> = {
      invoice: 'receipt_long',
      receipt: 'payments',
      inward: 'inventory_2',
      payment: 'account_balance_wallet',
      stock_movement: 'sync_alt',
      lead: 'leaderboard',
    };
    return icons[activity.type] || 'event_note';
  }

  label(value: string): string {
    return value
      .split('_')
      .filter(Boolean)
      .map((part) => part[0]?.toUpperCase() + part.slice(1))
      .join(' ');
  }

  private extractErrorMessage(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Cannot reach the API server. Check that the backend is running.';
    if (error.status === 401) return 'Your session has expired. Please sign in again.';
    if (error.status === 403) return 'You do not have permission to view the dashboard.';
    const payload = error.error as { message?: string } | undefined;
    return payload?.message || 'Unable to load dashboard data. Please try again.';
  }
}
