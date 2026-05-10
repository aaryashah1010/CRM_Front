import { Routes } from '@angular/router';

export const followupsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/followup-management/followup-management.component').then((m) => m.FollowUpManagementComponent),
  },
];
