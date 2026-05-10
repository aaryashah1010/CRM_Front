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
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import { Role, User, UserListFilters, UserListResponse, UserMetrics } from '../../models/user.model';
import { UserService } from '../../services/user.service';

type StatusFilter = 'all' | 'active' | 'inactive';
type UserFormMode = 'create' | 'edit';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './user-management.component.html',
  styleUrl: './user-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  readonly users = signal<ReadonlyArray<User>>([]);
  readonly roles = signal<ReadonlyArray<Role>>([]);
  readonly metrics = signal<UserMetrics | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly togglingUserId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly selectedUser = signal<User | null>(null);
  readonly formMode = signal<UserFormMode>('create');
  readonly isFormOpen = signal(false);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly roleId = signal<number | null>(null);
  readonly status = signal<StatusFilter>('all');
  readonly sortBy = signal('createdAt');
  readonly sortOrder = signal<'asc' | 'desc'>('desc');

  readonly activeRate = computed(() => {
    const metrics = this.metrics();
    if (!metrics || metrics.totalUsers === 0) return 0;
    return Math.round((metrics.activeUsers / metrics.totalUsers) * 100);
  });

  readonly pageStart = computed(() => {
    if (this.totalItems() === 0) return 0;
    return (this.page() - 1) * this.limit() + 1;
  });

  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly userForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    username: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(100),
        Validators.pattern(/^[a-z0-9._-]+$/),
      ],
    ],
    password: ['', [Validators.minLength(8), Validators.maxLength(128)]],
    roleId: [0, [Validators.required, Validators.min(1)]],
    phone: [''],
    isActive: [true],
  });

  private readonly fieldLabels = {
    fullName: 'Full name',
    email: 'Email',
    username: 'Username',
    password: 'Password',
    roleId: 'Role',
    phone: 'Phone',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      roles: this.userService.getRoles(),
      metrics: this.userService.getMetrics(),
      users: this.userService.listUsers(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ roles, metrics, users }) => {
          this.roles.set(roles);
          this.metrics.set(metrics);
          this.applyUserList(users);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.readError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.userService
      .listUsers(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyUserList(result);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.readError(error));
          this.isLoading.set(false);
        },
      });
  }

  applySearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(1);
    this.loadUsers();
  }

  applyRoleFilter(value: string): void {
    this.roleId.set(value ? Number(value) : null);
    this.page.set(1);
    this.loadUsers();
  }

  applyStatusFilter(value: StatusFilter): void {
    this.status.set(value);
    this.page.set(1);
    this.loadUsers();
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
    this.loadUsers();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadUsers();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedUser.set(null);
    this.formError.set(null);
    this.userForm.reset({
      fullName: '',
      email: '',
      username: '',
      password: '',
      roleId: this.roles()[0]?.id || 0,
      phone: '',
      isActive: true,
    });
    this.userForm.controls.password.setValidators([
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(128),
    ]);
    this.userForm.controls.password.updateValueAndValidity();
    this.isFormOpen.set(true);
  }

  openEditForm(user: User): void {
    this.formMode.set('edit');
    this.selectedUser.set(user);
    this.formError.set(null);
    this.userForm.reset({
      fullName: user.fullName,
      email: user.email,
      username: user.username,
      password: '',
      roleId: user.role.id,
      phone: user.phone || '',
      isActive: user.isActive,
    });
    this.userForm.controls.password.setValidators([
      Validators.minLength(8),
      Validators.maxLength(128),
    ]);
    this.userForm.controls.password.updateValueAndValidity();
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.selectedUser.set(null);
    this.formError.set(null);
  }

  saveUser(): void {
    this.formError.set(null);

    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.userForm, this.fieldLabels));
      return;
    }

    this.isSaving.set(true);
    const value = this.userForm.getRawValue();

    if (this.formMode() === 'create') {
      this.userService
        .createUser({
          fullName: value.fullName,
          email: value.email,
          username: value.username,
          password: value.password,
          roleId: Number(value.roleId),
          phone: value.phone || null,
          isActive: value.isActive,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => this.onSaveSuccess(),
          error: (error: HttpErrorResponse) => this.onSaveError(error),
        });
    } else {
      const userId = this.selectedUser()!.id;
      const updateObs = this.userService.updateUser(userId, {
        fullName: value.fullName,
        email: value.email,
        username: value.username,
        roleId: Number(value.roleId),
        phone: value.phone || null,
        isActive: value.isActive,
      });

      if (value.password) {
        forkJoin({
          update: updateObs,
          reset: this.userService.resetPassword(userId, value.password),
        })
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => this.onSaveSuccess(),
            error: (error: HttpErrorResponse) => this.onSaveError(error),
          });
      } else {
        updateObs.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: () => this.onSaveSuccess(),
          error: (error: HttpErrorResponse) => this.onSaveError(error),
        });
      }
    }
  }

  toggleActive(user: User): void {
    if (this.togglingUserId() !== null) return;

    this.togglingUserId.set(user.id);
    const request = user.isActive
      ? this.userService.deactivateUser(user.id)
      : this.userService.activateUser(user.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.togglingUserId.set(null);
        this.refreshMetrics();
        this.loadUsers();
      },
      error: (error: HttpErrorResponse) => {
        this.togglingUserId.set(null);
        this.errorMessage.set(this.readError(error));
      },
    });
  }

  initials(user: User): string {
    return (
      user.fullName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('') || user.username.slice(0, 2).toUpperCase()
    );
  }

  formatDate(value: string | null): string {
    if (!value) return 'Never';
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  }

  rolePercent(count: number): number {
    const total = this.metrics()?.totalUsers || 0;
    if (total === 0) return 0;
    return Math.round((count / total) * 100);
  }

  private refreshMetrics(): void {
    this.userService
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
    this.loadUsers();
  }

  private onSaveError(error: HttpErrorResponse): void {
    this.formError.set(this.readError(error));
    this.isSaving.set(false);
  }

  private currentFilters(): UserListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      roleId: this.roleId() || undefined,
      isActive: this.status() === 'all' ? undefined : this.status() === 'active',
      sortBy: this.sortBy(),
      sortOrder: this.sortOrder(),
    };
  }

  private applyUserList(result: UserListResponse): void {
    this.users.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private readError(error: HttpErrorResponse): string {
    const body = error.error as { message?: string } | undefined;
    return body?.message || 'Request failed. Please try again.';
  }
}
