import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import {
  CategoryListFilters,
  CategoryListResponse,
  CategoryMetrics,
  CategoryOption,
  ProductCategory,
} from '../../models/category.model';
import { CategoryService } from '../../services/category.service';
import { buildCategoryPayload, categoryInitials, displayValue, readHttpError } from '../../utils/category.utils';

type StatusFilter = 'all' | 'active' | 'inactive';
type CategoryFormMode = 'create' | 'edit';

@Component({
  selector: 'app-product-category-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './product-category-management.component.html',
  styleUrl: './product-category-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCategoryManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly categoryService = inject(CategoryService);
  private readonly destroyRef = inject(DestroyRef);

  readonly categories = signal<ReadonlyArray<ProductCategory>>([]);
  readonly categoryOptions = signal<ReadonlyArray<CategoryOption>>([]);
  readonly metrics = signal<CategoryMetrics | null>(null);
  readonly selectedCategory = signal<ProductCategory | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<CategoryFormMode>('create');
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly status = signal<StatusFilter>('all');

  readonly pageStart = computed(() => this.totalItems() === 0 ? 0 : (this.page() - 1) * this.limit() + 1);
  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));
  readonly parentOptions = computed(() => this.categoryOptions().filter((item) => item.id !== this.selectedCategory()?.id));

  readonly categoryForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    code: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
    parentId: [0],
    description: [''],
    isActive: [true],
  });

  private readonly fieldLabels = {
    name: 'Category name',
    code: 'Category code',
    parentId: 'Parent category',
    description: 'Description',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      categoryOptions: this.categoryService.getCategoryTree(),
      metrics: this.categoryService.getMetrics(),
      categories: this.categoryService.listCategories(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categoryOptions, metrics, categories }) => {
          this.categoryOptions.set(categoryOptions);
          this.metrics.set(metrics);
          this.applyCategoryList(categories);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadCategories(): void {
    this.isLoading.set(true);
    this.categoryService.listCategories(this.currentFilters())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.applyCategoryList(result);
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
    this.loadCategories();
  }

  applyStatusFilter(value: string): void {
    this.status.set(value === 'active' || value === 'inactive' ? value : 'all');
    this.page.set(1);
    this.loadCategories();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadCategories();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadCategories();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedCategory.set(null);
    this.formError.set(null);
    this.categoryForm.reset({ name: '', code: '', parentId: 0, description: '', isActive: true });
    this.isFormOpen.set(true);
  }

  openEditForm(category: ProductCategory, event?: Event): void {
    event?.stopPropagation();
    this.formMode.set('edit');
    this.selectedCategory.set(category);
    this.formError.set(null);
    this.categoryForm.reset({
      name: category.name,
      code: category.code,
      parentId: category.parentId || 0,
      description: category.description || '',
      isActive: category.isActive,
    });
    this.isFormOpen.set(true);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.selectedCategory.set(null);
    this.formError.set(null);
  }

  saveCategory(): void {
    this.formError.set(null);
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.categoryForm, this.fieldLabels));
      return;
    }

    this.isSaving.set(true);
    const payload = buildCategoryPayload(this.categoryForm.getRawValue());
    const request = this.formMode() === 'create'
      ? this.categoryService.createCategory(payload)
      : this.categoryService.updateCategory(this.selectedCategory()!.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  toggleActive(category: ProductCategory, event?: Event): void {
    event?.stopPropagation();
    const request = category.isActive
      ? this.categoryService.deactivateCategory(category.id)
      : this.categoryService.activateCategory(category.id);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => this.errorMessage.set(readHttpError(error)),
    });
  }

  initials(category: ProductCategory): string {
    return categoryInitials(category.name, category.code);
  }

  display(value: string | number | null | undefined): string {
    return displayValue(value);
  }

  private currentFilters(): CategoryListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      isActive: this.status() === 'all' ? undefined : this.status() === 'active',
      sortBy: 'createdAt',
      sortOrder: 'desc',
    };
  }

  private applyCategoryList(result: CategoryListResponse): void {
    this.categories.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private refreshReferenceData(): void {
    forkJoin({
      categoryOptions: this.categoryService.getCategoryTree(),
      metrics: this.categoryService.getMetrics(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ categoryOptions, metrics }) => {
          this.categoryOptions.set(categoryOptions);
          this.metrics.set(metrics);
        },
        error: () => undefined,
      });
  }

  private onSaveSuccess(): void {
    this.isSaving.set(false);
    this.closeForm();
    this.refreshReferenceData();
    this.loadCategories();
  }
}
