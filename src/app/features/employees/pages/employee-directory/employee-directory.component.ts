import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import {
  Department,
  Employee,
  EmployeeListFilters,
  EmployeeListResponse,
  EmployeeMetrics,
  EmployeeSummary,
} from '../../models/employee.model';
import { EmployeeService } from '../../services/employee.service';
import {
  buildEmployeePayload,
  employeeInitials,
  formatEmployeeDate,
  readHttpError,
} from '../../utils/employee.utils';

type StatusFilter = 'all' | 'active' | 'inactive';
type EmployeeFormMode = 'create' | 'edit';

@Component({
  selector: 'app-employee-directory',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './employee-directory.component.html',
  styleUrl: './employee-directory.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeDirectoryComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  readonly employees = signal<ReadonlyArray<EmployeeSummary>>([]);
  readonly departments = signal<ReadonlyArray<Department>>([]);
  readonly metrics = signal<EmployeeMetrics | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly togglingEmployeeId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly selectedEmployee = signal<Employee | null>(null);
  readonly formMode = signal<EmployeeFormMode>('create');
  readonly isFormOpen = signal(false);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly departmentId = signal<number | null>(null);
  readonly designation = signal('');
  readonly status = signal<StatusFilter>('all');
  readonly sortBy = signal('createdAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');

  readonly activeRate = computed(() => {
    const metrics = this.metrics();
    if (!metrics || metrics.totalEmployees === 0) return 0;
    return Math.round((metrics.activeEmployees / metrics.totalEmployees) * 100);
  });

  readonly pageStart = computed(() => {
    if (this.totalItems() === 0) return 0;
    return (this.page() - 1) * this.limit() + 1;
  });

  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly employeeForm = this.fb.nonNullable.group({
    employeeCode: ['', [Validators.required, Validators.maxLength(50)]],
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    departmentId: [0],
    designation: [''],
    email: ['', [Validators.email, Validators.maxLength(255)]],
    phone: [''],
    dateOfJoining: [''],
    dateOfBirth: [''],
    gender: [''],
    address: [''],
    city: [''],
    state: [''],
    pincode: [''],
    bankName: [''],
    bankAccountNumber: [''],
    bankIfscCode: [''],
    bankBranch: [''],
    emergencyContactName: [''],
    emergencyContactPhone: [''],
    emergencyContactRelation: [''],
    isActive: [true],
  });

  private readonly fieldLabels = {
    employeeCode: 'Employee code',
    fullName: 'Full name',
    departmentId: 'Department',
    email: 'Email',
    dateOfJoining: 'Date of joining',
    dateOfBirth: 'Date of birth',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      departments: this.employeeService.getDepartments(),
      metrics: this.employeeService.getMetrics(),
      employees: this.employeeService.listEmployees(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ departments, metrics, employees }) => {
          this.departments.set(departments);
          this.metrics.set(metrics);
          this.applyEmployeeList(employees);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadEmployees(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.employeeService
      .listEmployees(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyEmployeeList(result);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  applySearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(1);
    this.loadEmployees();
  }

  applyDepartmentFilter(value: string): void {
    this.departmentId.set(value ? Number(value) : null);
    this.page.set(1);
    this.loadEmployees();
  }

  applyDesignationFilter(value: string): void {
    this.designation.set(value.trim());
    this.page.set(1);
    this.loadEmployees();
  }

  applyStatusFilter(value: StatusFilter): void {
    this.status.set(value);
    this.page.set(1);
    this.loadEmployees();
  }

  applyStatusFilterValue(value: string): void {
    if (value === 'active' || value === 'inactive') {
      this.applyStatusFilter(value);
      return;
    }
    this.applyStatusFilter('all');
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadEmployees();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadEmployees();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedEmployee.set(null);
    this.formError.set(null);
    this.employeeForm.reset({
      employeeCode: '',
      fullName: '',
      departmentId: this.departments()[0]?.id || 0,
      designation: '',
      email: '',
      phone: '',
      dateOfJoining: '',
      dateOfBirth: '',
      gender: '',
      address: '',
      city: '',
      state: '',
      pincode: '',
      bankName: '',
      bankAccountNumber: '',
      bankIfscCode: '',
      bankBranch: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      emergencyContactRelation: '',
      isActive: true,
    });
    this.isFormOpen.set(true);
  }

  openEditForm(employee: EmployeeSummary, event?: Event): void {
    event?.stopPropagation();
    if (this.isFetching()) return;

    this.isFetching.set(true);
    this.formError.set(null);

    this.employeeService
      .getEmployee(employee.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fullEmployee) => {
          this.isFetching.set(false);
          this.formMode.set('edit');
          this.selectedEmployee.set(fullEmployee);
          this.employeeForm.reset({
            employeeCode: fullEmployee.employeeCode,
            fullName: fullEmployee.fullName,
            departmentId: fullEmployee.departmentId || 0,
            designation: fullEmployee.designation || '',
            email: fullEmployee.email || '',
            phone: fullEmployee.phone || '',
            dateOfJoining: fullEmployee.dateOfJoining || '',
            dateOfBirth: fullEmployee.dateOfBirth || '',
            gender: fullEmployee.gender || '',
            address: fullEmployee.address || '',
            city: fullEmployee.city || '',
            state: fullEmployee.state || '',
            pincode: fullEmployee.pincode || '',
            bankName: fullEmployee.bankName || '',
            bankAccountNumber: fullEmployee.bankAccountNumber || '',
            bankIfscCode: fullEmployee.bankIfscCode || '',
            bankBranch: fullEmployee.bankBranch || '',
            emergencyContactName: fullEmployee.emergencyContactName || '',
            emergencyContactPhone: fullEmployee.emergencyContactPhone || '',
            emergencyContactRelation: fullEmployee.emergencyContactRelation || '',
            isActive: fullEmployee.isActive,
          });
          this.isFormOpen.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.selectedEmployee.set(null);
    this.formError.set(null);
  }

  saveEmployee(): void {
    this.formError.set(null);

    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.employeeForm, this.fieldLabels));
      return;
    }

    this.isSaving.set(true);
    const payload = buildEmployeePayload(this.employeeForm.getRawValue());

    const request = this.formMode() === 'create'
      ? this.employeeService.createEmployee(payload)
      : this.employeeService.updateEmployee(this.selectedEmployee()!.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => this.onSaveError(error),
    });
  }

  toggleActive(employee: EmployeeSummary, event?: Event): void {
    event?.stopPropagation();
    if (this.togglingEmployeeId() !== null) return;

    this.togglingEmployeeId.set(employee.id);
    const request = employee.isActive
      ? this.employeeService.deactivateEmployee(employee.id)
      : this.employeeService.activateEmployee(employee.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.togglingEmployeeId.set(null);
        this.refreshMetrics();
        this.loadEmployees();
      },
      error: (error: HttpErrorResponse) => {
        this.togglingEmployeeId.set(null);
        this.errorMessage.set(readHttpError(error));
      },
    });
  }

  viewProfile(employeeId: number): void {
    void this.router.navigate(['/employees', employeeId]);
  }

  initials(employee: EmployeeSummary): string {
    return employeeInitials(employee.fullName, employee.employeeCode);
  }

  formatDate(value: string | null): string {
    return formatEmployeeDate(value);
  }

  departmentPercent(count: number): number {
    const total = this.metrics()?.activeEmployees || 0;
    if (total === 0) return 0;
    return Math.round((count / total) * 100);
  }

  private refreshMetrics(): void {
    this.employeeService
      .getMetrics()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (metrics) => this.metrics.set(metrics),
        error: () => undefined,
      });
  }

  private onSaveSuccess(): void {
    this.isSaving.set(false);
    this.closeForm();
    this.refreshMetrics();
    this.loadEmployees();
  }

  private onSaveError(error: HttpErrorResponse): void {
    this.formError.set(readHttpError(error));
    this.isSaving.set(false);
  }

  private currentFilters(): EmployeeListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      departmentId: this.departmentId() || undefined,
      designation: this.designation() || undefined,
      isActive: this.status() === 'all' ? undefined : this.status() === 'active',
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }

  private applyEmployeeList(result: EmployeeListResponse): void {
    this.employees.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }
}
