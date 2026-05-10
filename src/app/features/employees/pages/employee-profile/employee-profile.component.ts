import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import { Department, Employee } from '../../models/employee.model';
import { EmployeeService } from '../../services/employee.service';
import {
  buildEmployeePayload,
  displayEmployeeValue,
  employeeInitials,
  formatEmployeeDate,
  maskBankAccount,
  readHttpError,
} from '../../utils/employee.utils';

@Component({
  selector: 'app-employee-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './employee-profile.component.html',
  styleUrl: './employee-profile.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly employeeService = inject(EmployeeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly employee = signal<Employee | null>(null);
  readonly departments = signal<ReadonlyArray<Department>>([]);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFormOpen = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);

  private readonly employeeId = Number(this.route.snapshot.paramMap.get('employeeId'));

  readonly profileForm = this.fb.nonNullable.group({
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
    if (!Number.isInteger(this.employeeId) || this.employeeId <= 0) {
      this.errorMessage.set('Invalid employee profile route.');
      return;
    }
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      departments: this.employeeService.getDepartments(),
      employee: this.employeeService.getEmployee(this.employeeId),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ departments, employee }) => {
          this.departments.set(departments);
          this.employee.set(employee);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  backToDirectory(): void {
    void this.router.navigate(['/employees']);
  }

  openEditForm(): void {
    const employee = this.employee();
    if (!employee) return;

    this.formError.set(null);
    this.profileForm.reset({
      employeeCode: employee.employeeCode,
      fullName: employee.fullName,
      departmentId: employee.departmentId || 0,
      designation: employee.designation || '',
      email: employee.email || '',
      phone: employee.phone || '',
      dateOfJoining: employee.dateOfJoining || '',
      dateOfBirth: employee.dateOfBirth || '',
      gender: employee.gender || '',
      address: employee.address || '',
      city: employee.city || '',
      state: employee.state || '',
      pincode: employee.pincode || '',
      bankName: employee.bankName || '',
      bankAccountNumber: employee.bankAccountNumber || '',
      bankIfscCode: employee.bankIfscCode || '',
      bankBranch: employee.bankBranch || '',
      emergencyContactName: employee.emergencyContactName || '',
      emergencyContactPhone: employee.emergencyContactPhone || '',
      emergencyContactRelation: employee.emergencyContactRelation || '',
      isActive: employee.isActive,
    });
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.formError.set(null);
  }

  saveEmployee(): void {
    this.formError.set(null);

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.profileForm, this.fieldLabels));
      return;
    }

    this.isSaving.set(true);
    this.employeeService
      .updateEmployee(this.employeeId, buildEmployeePayload(this.profileForm.getRawValue()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (employee) => {
          this.employee.set(employee);
          this.isSaving.set(false);
          this.closeForm();
        },
        error: (error: HttpErrorResponse) => {
          this.formError.set(readHttpError(error));
          this.isSaving.set(false);
        },
      });
  }

  toggleActive(): void {
    const employee = this.employee();
    if (!employee || this.isSaving()) return;

    this.isSaving.set(true);
    const request = employee.isActive
      ? this.employeeService.deactivateEmployee(employee.id)
      : this.employeeService.activateEmployee(employee.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updatedEmployee) => {
        this.employee.set(updatedEmployee);
        this.isSaving.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  initials(employee: Employee): string {
    return employeeInitials(employee.fullName, employee.employeeCode);
  }

  formatDate(value: string | null): string {
    return formatEmployeeDate(value);
  }

  displayValue(value: string | number | null | undefined): string {
    return displayEmployeeValue(value);
  }

  maskAccount(value: string | null): string {
    return maskBankAccount(value);
  }
}
