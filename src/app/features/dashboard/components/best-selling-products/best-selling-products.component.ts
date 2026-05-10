import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';

import { BestSellingProduct } from '../../models/dashboard.model';

@Component({
  selector: 'app-best-selling-products',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './best-selling-products.component.html',
  styleUrl: './best-selling-products.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BestSellingProductsComponent {
  private readonly productsState = signal<ReadonlyArray<BestSellingProduct>>([]);

  @Input({ required: true })
  set products(value: ReadonlyArray<BestSellingProduct> | null | undefined) {
    this.productsState.set(value ?? []);
  }

  @Input() loading = false;

  readonly products$ = computed(() => this.productsState());
  readonly hasData = computed(() => this.productsState().length > 0);
}
