import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import {
  FollowUp,
  FollowUpListFilters,
  FollowUpListResponse,
  FollowUpListStatus,
  FollowUpMetrics,
  FollowUpOptions,
  FollowUpStatus,
  FollowUpType,
} from '../../models/followup.model';
import { FollowUpService } from '../../services/followup.service';
import {
  buildFollowUpPayload,
  buildFollowUpUpdatePayload,
  defaultDateTimeInput,
  followUpIcon,
  formatCurrency,
  formatDate,
  formatDateTime,
  labelize,
  readHttpError,
  statusTone,
  toDateInput,
  toDateTimeInput,
} from '../../utils/followup.utils';

type FollowUpFormMode = 'create' | 'edit';

@Component({
  selector: 'app-followup-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './followup-management.component.html',
  styleUrl: './followup-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FollowUpManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly followUpService = inject(FollowUpService);
  private readonly destroyRef = inject(DestroyRef);

  readonly followUps = signal<ReadonlyArray<FollowUp>>([]);
  readonly metrics = signal<FollowUpMetrics | null>(null);
  readonly options = signal<FollowUpOptions | null>(null);
  readonly selectedFollowUp = signal<FollowUp | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly isFormOpen = signal(false);
  readonly formMode = signal<FollowUpFormMode>('create');
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly status = signal<FollowUpListStatus>('upcoming');
  readonly followUpType = signal<'all' | FollowUpType>('all');
  readonly assignedTo = signal<number | null>(null);
  readonly leadId = signal<number | null>(null);

  readonly pageStart = computed(() => this.totalItems() === 0 ? 0 : (this.page() - 1) * this.limit() + 1);
  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly followUpForm = this.fb.nonNullable.group({
    leadId: [0, [Validators.required, Validators.min(1)]],
    followUpType: ['call' as FollowUpType, [Validators.required]],
    status: ['scheduled' as FollowUpStatus, [Validators.required]],
    scheduledAt: ['', [Validators.required]],
    completedAt: [''],
    assignedTo: [0],
    subject: ['', [Validators.required, Validators.maxLength(255)]],
    notes: [''],
    nextFollowUpDate: [''],
    isActive: [true],
  });

  private readonly fieldLabels = {
    leadId: 'Lead',
    followUpType: 'Activity type',
    status: 'Status',
    scheduledAt: 'Scheduled date and time',
    subject: 'Subject',
  };

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      options: this.followUpService.getOptions(),
      metrics: this.followUpService.getMetrics(),
      followUps: this.followUpService.listFollowUps(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ options, metrics, followUps }) => {
          this.options.set(options);
          this.metrics.set(metrics);
          this.applyList(followUps);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadFollowUps(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      metrics: this.followUpService.getMetrics(),
      followUps: this.followUpService.listFollowUps(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ metrics, followUps }) => {
          this.metrics.set(metrics);
          this.applyList(followUps);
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
    this.loadFollowUps();
  }

  applyStatus(value: string): void {
    this.status.set(this.toListStatus(value));
    this.page.set(1);
    this.loadFollowUps();
  }

  applyTab(status: FollowUpListStatus): void {
    this.status.set(status);
    this.page.set(1);
    this.loadFollowUps();
  }

  applyType(value: string): void {
    this.followUpType.set(this.isFollowUpType(value) ? value : 'all');
    this.page.set(1);
    this.loadFollowUps();
  }

  applyAssignee(value: string): void {
    this.assignedTo.set(Number(value) || null);
    this.page.set(1);
    this.loadFollowUps();
  }

  applyLead(value: string): void {
    this.leadId.set(Number(value) || null);
    this.page.set(1);
    this.loadFollowUps();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadFollowUps();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadFollowUps();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedFollowUp.set(null);
    this.formError.set(null);
    this.followUpForm.reset({
      leadId: this.leadId() || this.options()?.leads[0]?.id || 0,
      followUpType: 'call',
      status: 'scheduled',
      scheduledAt: defaultDateTimeInput(),
      completedAt: '',
      assignedTo: this.assignedTo() || this.options()?.assignees[0]?.id || 0,
      subject: '',
      notes: '',
      nextFollowUpDate: '',
      isActive: true,
    });
    this.isFormOpen.set(true);
  }

  openEditForm(followUp: FollowUp, event?: Event): void {
    event?.stopPropagation();
    this.fetchFollowUp(followUp.id, (fullFollowUp) => {
      this.formMode.set('edit');
      this.selectedFollowUp.set(fullFollowUp);
      this.formError.set(null);
      this.followUpForm.reset({
        leadId: fullFollowUp.leadId,
        followUpType: fullFollowUp.followUpType,
        status: fullFollowUp.status,
        scheduledAt: toDateTimeInput(fullFollowUp.scheduledAt),
        completedAt: toDateTimeInput(fullFollowUp.completedAt),
        assignedTo: fullFollowUp.assignedTo || 0,
        subject: fullFollowUp.subject || '',
        notes: fullFollowUp.notes || '',
        nextFollowUpDate: toDateInput(fullFollowUp.nextFollowUpDate),
        isActive: fullFollowUp.isActive,
      });
      this.isFormOpen.set(true);
    });
  }

  openDetails(followUp: FollowUp): void {
    this.fetchFollowUp(followUp.id, (fullFollowUp) => this.selectedFollowUp.set(fullFollowUp));
  }

  closeDetails(): void {
    if (!this.isFormOpen()) this.selectedFollowUp.set(null);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.formError.set(null);
    if (this.formMode() === 'create') this.selectedFollowUp.set(null);
  }

  saveFollowUp(): void {
    this.formError.set(null);
    if (this.followUpForm.invalid) {
      this.followUpForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.followUpForm, this.fieldLabels));
      return;
    }

    this.isSaving.set(true);
    const value = this.followUpForm.getRawValue();
    const request = this.formMode() === 'create'
      ? this.followUpService.createFollowUp(buildFollowUpPayload(value))
      : this.followUpService.updateFollowUp(this.selectedFollowUp()!.id, buildFollowUpUpdatePayload(value));

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  completeFollowUp(followUp: FollowUp, event?: Event): void {
    event?.stopPropagation();
    if (this.isSaving()) return;
    this.isSaving.set(true);
    this.followUpService.completeFollowUp(followUp.id, { completedAt: new Date().toISOString() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onActionSuccess(),
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isSaving.set(false);
        },
      });
  }

  cancelFollowUp(followUp: FollowUp, event?: Event): void {
    event?.stopPropagation();
    if (this.isSaving() || !window.confirm('Cancel this follow-up?')) return;
    this.isSaving.set(true);
    this.followUpService.cancelFollowUp(followUp.id, {})
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.onActionSuccess(),
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isSaving.set(false);
        },
      });
  }

  label(value: string | null | undefined): string {
    return labelize(value);
  }

  icon(type: FollowUpType): string {
    return followUpIcon(type);
  }

  tone(followUp: FollowUp): string {
    return statusTone(followUp);
  }

  formatActivityDate(value: string | null): string {
    return formatDate(value);
  }

  formatActivityDateTime(value: string | null): string {
    return formatDateTime(value);
  }

  formatMoney(value: number): string {
    return formatCurrency(value);
  }

  leadDisplay(followUp: FollowUp): string {
    return followUp.lead.customerCompany || followUp.lead.customerName || followUp.lead.leadNumber;
  }

  leadOptionLabel(leadId: number): string {
    const lead = this.options()?.leads.find((item) => item.id === leadId);
    return lead ? `${lead.leadNumber} / ${lead.customerCompany || lead.customerName || 'Lead'}` : 'Select lead';
  }

  typeCount(type: FollowUpType): number {
    return this.metrics()?.byType.find((item) => item.followUpType === type)?.followUpCount ?? 0;
  }

  tabCount(status: FollowUpListStatus): number {
    if (status === 'upcoming') return this.metrics()?.openFollowUps ?? 0;
    if (status === 'overdue') return this.metrics()?.overdueFollowUps ?? 0;
    if (status === 'due_today') return this.metrics()?.dueTodayFollowUps ?? 0;
    if (status === 'completed') return this.metrics()?.completedFollowUps ?? 0;
    return this.metrics()?.totalFollowUps ?? 0;
  }

  private fetchFollowUp(followUpId: number, onSuccess: (followUp: FollowUp) => void): void {
    if (this.isFetching()) return;
    this.isFetching.set(true);
    this.followUpService.getFollowUp(followUpId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (followUp) => {
          this.isFetching.set(false);
          onSuccess(followUp);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  private currentFilters(): FollowUpListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      status: this.status(),
      followUpType: this.followUpType(),
      assignedTo: this.assignedTo(),
      leadId: this.leadId(),
      isActive: true,
      sortBy: this.status() === 'completed' ? 'completedAt' : 'scheduledAt',
      sortOrder: this.status() === 'completed' ? 'desc' : 'asc',
    };
  }

  private applyList(result: FollowUpListResponse): void {
    this.followUps.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private onSaveSuccess(): void {
    this.isSaving.set(false);
    this.closeForm();
    this.loadFollowUps();
  }

  private onActionSuccess(): void {
    this.isSaving.set(false);
    this.closeDetails();
    this.loadFollowUps();
  }

  private isFollowUpType(value: string): value is FollowUpType {
    return value === 'call' || value === 'email' || value === 'meeting' || value === 'demo' || value === 'other';
  }

  private toListStatus(value: string): FollowUpListStatus {
    const allowed: FollowUpListStatus[] = ['all', 'open', 'upcoming', 'overdue', 'due_today', 'scheduled', 'completed', 'cancelled', 'rescheduled'];
    return allowed.includes(value as FollowUpListStatus) ? value as FollowUpListStatus : 'upcoming';
  }
}
