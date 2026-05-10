import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';

import { MonthlySales, MonthlySalesPoint } from '../../models/dashboard.model';

interface BarViewModel {
  readonly point: MonthlySalesPoint;
  readonly heightPercent: number;
}

@Component({
  selector: 'app-monthly-sales-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './monthly-sales-chart.component.html',
  styleUrl: './monthly-sales-chart.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MonthlySalesChartComponent {
  private readonly dataState = signal<MonthlySales | null>(null);

  @Input({ required: true })
  set data(value: MonthlySales | null) {
    this.dataState.set(value);
  }

  @Input() loading = false;

  readonly bars = computed<ReadonlyArray<BarViewModel>>(() => {
    const data = this.dataState();
    if (!data || data.points.length === 0) return [];

    const peak = Math.max(data.peakAmount, 1);

    return data.points.map((point) => ({
      point,
      heightPercent: Math.max(4, Math.round((point.amount / peak) * 100)),
    }));
  });

  readonly hasData = computed(() => this.bars().length > 0);
}
