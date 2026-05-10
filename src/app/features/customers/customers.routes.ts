import { Routes } from '@angular/router';

export const customersRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/customer-directory/customer-directory.component').then((m) => m.CustomerDirectoryComponent),
  },
  {
    path: ':customerId',
    loadComponent: () =>
      import('./pages/customer-profile/customer-profile.component').then((m) => m.CustomerProfileComponent),
  },
];
