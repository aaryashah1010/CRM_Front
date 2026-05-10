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
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';

import { SalesOrder, SalesOrderStatus } from '../../models/sales-order.model';
import { SalesOrderService } from '../../services/sales-order.service';
import {
  STATUS_TIMELINE,
  customerInitials,
  displayValue,
  formatCurrency,
  formatDateShort,
  formatDateTime,
  readHttpError,
  statusLabel,
  statusTone,
} from '../../utils/sales-order.utils';

interface TimelineStep {
  status: SalesOrderStatus;
  label: string;
  reached: boolean;
  current: boolean;
  icon: string;
}

@Component({
  selector: 'app-sales-order-detail',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sales-order-detail.component.html',
  styleUrl: './sales-order-detail.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalesOrderDetailComponent implements OnInit {
  private readonly salesOrderService = inject(SalesOrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly salesOrderId = Number(this.route.snapshot.paramMap.get('salesOrderId'));

  readonly order = signal<SalesOrder | null>(null);
  readonly isLoading = signal(false);
  readonly isWorking = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly actionMessage = signal<string | null>(null);

  readonly timeline = computed<ReadonlyArray<TimelineStep>>(() => {
    const order = this.order();
    if (!order) return [];

    if (order.status === 'cancelled') {
      return STATUS_TIMELINE.map((status) => ({
        status,
        label: statusLabel(status),
        reached: false,
        current: false,
        icon: this.iconForStatus(status, false, false),
      }));
    }

    const currentIndex = STATUS_TIMELINE.indexOf(order.status as SalesOrderStatus);
    return STATUS_TIMELINE.map((status, index) => {
      const reached = currentIndex >= 0 && index < currentIndex;
      const current = currentIndex >= 0 && index === currentIndex;
      return {
        status,
        label: statusLabel(status),
        reached,
        current,
        icon: this.iconForStatus(status, reached, current),
      };
    });
  });

  readonly progressPercent = computed(() => {
    const order = this.order();
    if (!order || order.status === 'cancelled') return 0;
    const currentIndex = STATUS_TIMELINE.indexOf(order.status as SalesOrderStatus);
    if (currentIndex <= 0) return 0;
    return (currentIndex / (STATUS_TIMELINE.length - 1)) * 100;
  });

  readonly canConfirm = computed(() => this.order()?.status === 'draft');
  readonly canDispatch = computed(() => {
    const status = this.order()?.status;
    return status === 'confirmed' || status === 'partially_dispatched';
  });
  readonly canCancel = computed(() => {
    const status = this.order()?.status;
    return status === 'draft' || status === 'confirmed' || status === 'partially_dispatched';
  });
  readonly canCreateInvoice = computed(() => this.order()?.status === 'dispatched');

  ngOnInit(): void {
    if (!Number.isInteger(this.salesOrderId) || this.salesOrderId <= 0) {
      this.errorMessage.set('Invalid sales order route.');
      return;
    }
    this.loadOrder();
  }

  loadOrder(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.actionMessage.set(null);

    this.salesOrderService
      .getSalesOrder(this.salesOrderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  backToList(): void {
    void this.router.navigate(['/sales-orders']);
  }

  confirmOrder(): void {
    this.runAction(this.salesOrderService.confirmSalesOrder(this.salesOrderId), 'Sales order confirmed');
  }

  dispatchOrder(): void {
    this.runAction(this.salesOrderService.dispatchSalesOrder(this.salesOrderId), 'Sales order dispatched');
  }

  cancelOrder(): void {
    this.runAction(this.salesOrderService.cancelSalesOrder(this.salesOrderId), 'Sales order cancelled');
  }

  createInvoice(): void {
    if (!this.canCreateInvoice() || this.isWorking()) return;

    this.isWorking.set(true);
    this.errorMessage.set(null);
    this.actionMessage.set(null);

    this.salesOrderService
      .convertToInvoice(this.salesOrderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.order.set(result.salesOrder);
          this.isWorking.set(false);
          void this.router.navigate(['/invoices'], {
            queryParams: { invoiceId: result.invoice.id },
          });
        },
        error: (error: HttpErrorResponse) => {
          this.isWorking.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  customerInitials(name: string | null | undefined): string {
    return customerInitials(name || 'Customer', this.order()?.orderNumber || '');
  }

  formatCurrency = formatCurrency;
  formatDate = formatDateShort;
  formatDateTime = formatDateTime;
  statusLabel = statusLabel;
  statusTone = statusTone;
  displayValue = displayValue;

  private runAction(request$: Observable<SalesOrder>, successMessage: string): void {
    if (this.isWorking()) return;

    this.isWorking.set(true);
    this.errorMessage.set(null);
    this.actionMessage.set(null);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.order.set(updated);
        this.isWorking.set(false);
        this.actionMessage.set(successMessage);
      },
      error: (error: HttpErrorResponse) => {
        this.isWorking.set(false);
        this.errorMessage.set(readHttpError(error));
      },
    });
  }

  private iconForStatus(status: SalesOrderStatus, reached: boolean, current: boolean): string {
    if (reached) return 'check';
    if (current) {
      switch (status) {
        case 'partially_dispatched': return 'sync';
        case 'dispatched': return 'local_shipping';
        case 'confirmed': return 'check';
        default: return 'edit_note';
      }
    }
    switch (status) {
      case 'draft': return 'edit_note';
      case 'confirmed': return 'check';
      case 'partially_dispatched': return 'sync';
      case 'dispatched': return 'local_shipping';
      default: return 'circle';
    }
  }
}
