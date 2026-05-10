import { Routes } from '@angular/router';

export const vendorsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/vendor-management/vendor-management.component').then((m) => m.VendorManagementComponent),
  },
];
