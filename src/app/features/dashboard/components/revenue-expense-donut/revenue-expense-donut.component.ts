import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';

@Component({
  selector: 'app-revenue-expense-donut',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './revenue-expense-donut.component.html',
  styleUrl: './revenue-expense-donut.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevenueExpenseDonutComponent {
  private readonly revenueState = signal<number>(0);
  private readonly expenseState = signal<number>(0);

  @Input({ required: true })
  set revenue(value: number) {
    this.revenueState.set(Math.max(0, value || 0));
  }

  @Input({ required: true })
  set expense(value: number) {
    this.expenseState.set(Math.max(0, value || 0));
  }

  @Input() loading = false;

  readonly revenueAmount = computed(() => this.revenueState());
  readonly expenseAmount = computed(() => this.expenseState());
  readonly netProfit = computed(() => this.revenueAmount() - this.expenseAmount());

  readonly revenueShare = computed(() => {
    const total = this.revenueAmount() + this.expenseAmount();
    if (total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((this.revenueAmount() / total) * 100)));
  });

  readonly donutBackground = computed(() => {
    const share = this.revenueShare();
    return `conic-gradient(var(--color-primary) 0% ${share}%, var(--color-secondary-container) ${share}% 100%)`;
  });
}
