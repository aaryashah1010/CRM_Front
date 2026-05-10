import { Routes } from '@angular/router';

export const salesOrdersRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/sales-order-list/sales-order-list.component').then((m) => m.SalesOrderListComponent),
  },
  {
    path: ':salesOrderId',
    loadComponent: () =>
      import('./pages/sales-order-detail/sales-order-detail.component').then((m) => m.SalesOrderDetailComponent),
  },
];
