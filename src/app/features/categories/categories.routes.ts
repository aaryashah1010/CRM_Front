import { Routes } from '@angular/router';

export const categoriesRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/product-category-management/product-category-management.component')
        .then((m) => m.ProductCategoryManagementComponent),
  },
];
