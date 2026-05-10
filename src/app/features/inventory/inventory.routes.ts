import { Routes } from '@angular/router';

export const inventoryRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/inventory-overview/inventory-overview.component').then((m) => m.InventoryOverviewComponent),
  },
];
