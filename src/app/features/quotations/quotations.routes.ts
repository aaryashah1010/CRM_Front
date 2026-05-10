import { Routes } from '@angular/router';

export const quotationsRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/quotation-list/quotation-list.component').then((m) => m.QuotationListComponent),
  },
  {
    path: 'new',
    loadComponent: () =>
      import('./pages/quotation-form/quotation-form.component').then((m) => m.QuotationFormComponent),
  },
  {
    path: ':quotationId',
    loadComponent: () =>
      import('./pages/quotation-form/quotation-form.component').then((m) => m.QuotationFormComponent),
  },
];
