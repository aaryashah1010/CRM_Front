import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';

import { TopCustomer } from '../../models/dashboard.model';

interface CustomerView extends TopCustomer {
  readonly initials: string;
  readonly tier: string;
  readonly avatarClass: string;
}

const TIER_PRESETS: ReadonlyArray<{ tier: string; avatarClass: string }> = [
  { tier: 'Tier 1 Partner', avatarClass: 'bg-primary-container text-on-primary-container' },
  { tier: 'Tier 2 Partner', avatarClass: 'bg-tertiary-fixed-dim text-on-tertiary-fixed' },
  { tier: 'Tier 1 Partner', avatarClass: 'bg-secondary-fixed text-on-secondary-fixed' },
  { tier: 'Tier 2 Partner', avatarClass: 'bg-secondary-container text-on-secondary-container' },
  { tier: 'Tier 3 Partner', avatarClass: 'bg-surface-container-high text-on-surface' },
];

@Component({
  selector: 'app-top-customers',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './top-customers.component.html',
  styleUrl: './top-customers.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopCustomersComponent {
  private readonly customersState = signal<ReadonlyArray<TopCustomer>>([]);

  @Input({ required: true })
  set customers(value: ReadonlyArray<TopCustomer> | null | undefined) {
    this.customersState.set(value ?? []);
  }

  @Input() loading = false;

  readonly views = computed<ReadonlyArray<CustomerView>>(() =>
    this.customersState().map((customer, index) => {
      const preset = TIER_PRESETS[index % TIER_PRESETS.length];
      return {
        ...customer,
        initials: buildInitials(customer.name),
        tier: preset.tier,
        avatarClass: preset.avatarClass,
      };
    })
  );

  readonly hasData = computed(() => this.customersState().length > 0);
}

const buildInitials = (name: string): string => {
  if (!name) return '??';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  const initials = parts.map((part) => part.charAt(0).toUpperCase()).join('');
  return initials || name.slice(0, 2).toUpperCase();
};
