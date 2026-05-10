import { Routes } from '@angular/router';

export const invoicesRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/invoice-management/invoice-management.component').then((m) => m.InvoiceManagementComponent),
  },
];
