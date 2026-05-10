import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export type KpiTone = 'default' | 'critical';
export type KpiTrend = 'up' | 'down' | 'neutral' | 'warning' | 'info';

@Component({
  selector: 'app-kpi-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './kpi-card.component.html',
  styleUrl: './kpi-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiCardComponent {
  @Input({ required: true }) label = '';
  @Input({ required: true }) value: string | number | null = '';
  @Input({ required: true }) icon = '';
  @Input() tone: KpiTone = 'default';
  @Input() trend: KpiTrend = 'neutral';
  @Input() trendIcon: string | null = null;
  @Input() caption: string | null = null;
  @Input() loading = false;

  get trendIconValue(): string {
    if (this.trendIcon) return this.trendIcon;
    switch (this.trend) {
      case 'up':       return 'trending_up';
      case 'down':     return 'trending_down';
      case 'warning':  return 'warning';
      case 'info':     return 'schedule';
      case 'neutral':
      default:         return 'horizontal_rule';
    }
  }

  get trendClass(): string {
    if (this.tone === 'critical') return 'text-on-error-container';
    switch (this.trend) {
      case 'up':       return 'text-green-600';
      case 'down':     return 'text-error';
      case 'warning':  return 'text-error';
      case 'info':     return 'text-on-primary-fixed-variant';
      case 'neutral':
      default:         return 'text-on-surface-variant';
    }
  }

  get cardClass(): string {
    return this.tone === 'critical'
      ? 'bg-error-container border border-error'
      : 'bg-surface-container-lowest border border-outline-variant';
  }

  get labelClass(): string {
    return this.tone === 'critical'
      ? 'text-on-error-container'
      : 'text-on-surface-variant';
  }

  get valueClass(): string {
    return this.tone === 'critical' ? 'text-on-error-container' : 'text-on-surface';
  }

  get iconClass(): string {
    return this.tone === 'critical' ? 'text-on-error-container' : 'text-primary';
  }

  get iconStyle(): Record<string, string> {
    return this.tone === 'critical' ? { 'font-variation-settings': "'FILL' 1" } : {};
  }
}
