import { Routes } from '@angular/router';

export const purchaseOrdersRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/purchase-order-management/purchase-order-management.component')
        .then((m) => m.PurchaseOrderManagementComponent),
  },
];
