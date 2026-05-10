import { Routes } from '@angular/router';

export const leadsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/lead-management/lead-management.component').then((m) => m.LeadManagementComponent),
  },
];
