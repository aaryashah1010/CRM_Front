import { Routes } from '@angular/router';

export const productsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/product-management/product-management.component').then((m) => m.ProductManagementComponent),
  },
];
