import { Routes } from '@angular/router';

export const paymentsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/payment-management/payment-management.component')
        .then((m) => m.PaymentManagementComponent),
  },
];
