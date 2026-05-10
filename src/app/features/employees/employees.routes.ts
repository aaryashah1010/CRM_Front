import { Routes } from '@angular/router';

export const employeesRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/employee-directory/employee-directory.component').then((m) => m.EmployeeDirectoryComponent),
  },
  {
    path: ':employeeId',
    loadComponent: () =>
      import('./pages/employee-profile/employee-profile.component').then((m) => m.EmployeeProfileComponent),
  },
];
