import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { formValidationMessage } from '../../../../core/forms/validation.utils';
import {
  Lead,
  LeadListFilters,
  LeadListResponse,
  LeadMetrics,
  LeadOptions,
  LeadPipelineStage,
  LeadPriority,
  LeadSource,
  LeadStatus,
  LeadSummary,
} from '../../models/lead.model';
import { LeadService } from '../../services/lead.service';
import { buildFollowUpPayload, buildLeadPayload, formatCurrency, formatDate, labelize, readHttpError } from '../../utils/lead.utils';

type ViewMode = 'pipeline' | 'table';
type LeadFormMode = 'create' | 'edit';

@Component({
  selector: 'app-lead-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './lead-management.component.html',
  styleUrl: './lead-management.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeadManagementComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly leadService = inject(LeadService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  readonly leads = signal<ReadonlyArray<LeadSummary>>([]);
  readonly pipeline = signal<ReadonlyArray<LeadPipelineStage>>([]);
  readonly metrics = signal<LeadMetrics | null>(null);
  readonly options = signal<LeadOptions | null>(null);
  readonly selectedLead = signal<Lead | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly isFetching = signal(false);
  readonly convertingLeadId = signal<number | null>(null);
  readonly isFormOpen = signal(false);
  readonly isFollowUpOpen = signal(false);
  readonly formMode = signal<LeadFormMode>('create');
  readonly viewMode = signal<ViewMode>('pipeline');
  readonly errorMessage = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly followUpError = signal<string | null>(null);
  readonly page = signal(1);
  readonly limit = signal(10);
  readonly totalItems = signal(0);
  readonly totalPages = signal(1);
  readonly search = signal('');
  readonly status = signal<'all' | LeadStatus>('all');
  readonly source = signal<'all' | LeadSource>('all');
  readonly priority = signal<'all' | LeadPriority>('all');
  readonly assignedTo = signal<number | null>(null);

  readonly pageStart = computed(() => this.totalItems() === 0 ? 0 : (this.page() - 1) * this.limit() + 1);
  readonly pageEnd = computed(() => Math.min(this.page() * this.limit(), this.totalItems()));

  readonly leadForm = this.fb.nonNullable.group({
    customerId: [0],
    customerName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    customerEmail: ['', [Validators.email, Validators.maxLength(255)]],
    customerPhone: [''],
    customerCompany: [''],
    source: ['' as LeadSource | ''],
    priority: ['medium' as LeadPriority, [Validators.required]],
    status: ['new' as LeadStatus, [Validators.required]],
    assignedTo: [0],
    expectedValue: [0, [Validators.min(0)]],
    expectedCloseDate: [''],
    notes: [''],
    lostReason: [''],
    isActive: [true],
  });

  readonly followUpForm = this.fb.nonNullable.group({
    followUpType: ['call' as const, [Validators.required]],
    status: ['scheduled' as const, [Validators.required]],
    scheduledAt: ['', [Validators.required]],
    assignedTo: [0],
    subject: ['', [Validators.maxLength(255)]],
    notes: [''],
    nextFollowUpDate: [''],
  });

  private readonly leadFieldLabels = {
    customerName: 'Lead contact name',
    customerEmail: 'Email',
    priority: 'Priority',
    status: 'Status',
    expectedValue: 'Expected value',
  };

  private readonly followUpFieldLabels = {
    followUpType: 'Follow-up type',
    status: 'Follow-up status',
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
      options: this.leadService.getOptions(),
      metrics: this.leadService.getMetrics(),
      pipeline: this.leadService.getPipeline(),
      leads: this.leadService.listLeads(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ options, metrics, pipeline, leads }) => {
          this.options.set(options);
          this.metrics.set(metrics);
          this.pipeline.set(pipeline);
          this.applyLeadList(leads);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  loadLeads(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    forkJoin({
      metrics: this.leadService.getMetrics(),
      pipeline: this.leadService.getPipeline(),
      leads: this.leadService.listLeads(this.currentFilters()),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ metrics, pipeline, leads }) => {
          this.metrics.set(metrics);
          this.pipeline.set(pipeline);
          this.applyLeadList(leads);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(readHttpError(error));
          this.isLoading.set(false);
        },
      });
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  applySearch(value: string): void {
    this.search.set(value.trim());
    this.page.set(1);
    this.loadLeads();
  }

  applyStatus(value: string): void {
    this.status.set(this.isLeadStatus(value) ? value : 'all');
    this.page.set(1);
    this.loadLeads();
  }

  applySource(value: string): void {
    this.source.set(this.isLeadSource(value) ? value : 'all');
    this.page.set(1);
    this.loadLeads();
  }

  applyPriority(value: string): void {
    this.priority.set(value === 'low' || value === 'medium' || value === 'high' ? value : 'all');
    this.page.set(1);
    this.loadLeads();
  }

  applyAssignee(value: string): void {
    this.assignedTo.set(Number(value) || null);
    this.page.set(1);
    this.loadLeads();
  }

  changeLimit(value: string): void {
    this.limit.set(Number(value));
    this.page.set(1);
    this.loadLeads();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page()) return;
    this.page.set(page);
    this.loadLeads();
  }

  openCreateForm(): void {
    this.formMode.set('create');
    this.selectedLead.set(null);
    this.formError.set(null);
    this.leadForm.reset({
      customerId: 0,
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      customerCompany: '',
      source: '',
      priority: 'medium',
      status: 'new',
      assignedTo: this.options()?.assignees[0]?.id || 0,
      expectedValue: 0,
      expectedCloseDate: '',
      notes: '',
      lostReason: '',
      isActive: true,
    });
    this.isFormOpen.set(true);
  }

  openEditForm(lead: LeadSummary, event?: Event): void {
    event?.stopPropagation();
    this.fetchLead(lead.id, (fullLead) => {
      this.formMode.set('edit');
      this.selectedLead.set(fullLead);
      this.leadForm.reset({
        customerId: fullLead.customerId || 0,
        customerName: fullLead.customerName || '',
        customerEmail: fullLead.customerEmail || '',
        customerPhone: fullLead.customerPhone || '',
        customerCompany: fullLead.customerCompany || '',
        source: fullLead.source || '',
        priority: fullLead.priority,
        status: fullLead.status,
        assignedTo: fullLead.assignedTo || 0,
        expectedValue: fullLead.expectedValue,
        expectedCloseDate: fullLead.expectedCloseDate || '',
        notes: fullLead.notes || '',
        lostReason: fullLead.lostReason || '',
        isActive: fullLead.isActive,
      });
      this.isFormOpen.set(true);
    });
  }

  openDetails(lead: LeadSummary): void {
    this.fetchLead(lead.id, (fullLead) => this.selectedLead.set(fullLead));
  }

  closeDetails(): void {
    if (!this.isFormOpen() && !this.isFollowUpOpen()) this.selectedLead.set(null);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.formError.set(null);
    if (this.formMode() === 'create') this.selectedLead.set(null);
  }

  saveLead(): void {
    this.formError.set(null);
    if (this.leadForm.invalid) {
      this.leadForm.markAllAsTouched();
      this.formError.set(formValidationMessage(this.leadForm, this.leadFieldLabels));
      return;
    }

    const payload = buildLeadPayload(this.leadForm.getRawValue());
    if (!payload.customerId && !payload.customerName) {
      this.formError.set('Lead contact name is required when no existing customer is selected.');
      return;
    }
    if (payload.status === 'lost' && !payload.lostReason) {
      this.formError.set('Lost reason is required when marking a lead as lost.');
      return;
    }

    this.isSaving.set(true);
    const request = this.formMode() === 'create'
      ? this.leadService.createLead(payload)
      : this.leadService.updateLead(this.selectedLead()!.id, payload);

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onSaveSuccess(),
      error: (error: HttpErrorResponse) => {
        this.formError.set(readHttpError(error));
        this.isSaving.set(false);
      },
    });
  }

  openFollowUpForm(lead: LeadSummary | Lead, event?: Event): void {
    event?.stopPropagation();
    const open = (fullLead: Lead) => {
      this.selectedLead.set(fullLead);
      this.followUpError.set(null);
      this.followUpForm.reset({
        followUpType: 'call',
        status: 'scheduled',
        scheduledAt: new Date().toISOString().slice(0, 16),
        assignedTo: fullLead.assignedTo || this.options()?.assignees[0]?.id || 0,
        subject: '',
        notes: '',
        nextFollowUpDate: '',
      });
      this.isFollowUpOpen.set(true);
    };

    if ('followUps' in lead) open(lead);
    else this.fetchLead(lead.id, open);
  }

  closeFollowUpForm(): void {
    this.isFollowUpOpen.set(false);
    this.followUpError.set(null);
  }

  saveFollowUp(): void {
    this.followUpError.set(null);
    if (this.followUpForm.invalid) {
      this.followUpForm.markAllAsTouched();
      this.followUpError.set(formValidationMessage(this.followUpForm, this.followUpFieldLabels));
      return;
    }

    const lead = this.selectedLead();
    if (!lead) return;

    this.isSaving.set(true);
    this.leadService.createFollowUp(lead.id, buildFollowUpPayload(this.followUpForm.getRawValue()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updatedLead) => {
          this.selectedLead.set(updatedLead);
          this.isSaving.set(false);
          this.closeFollowUpForm();
          this.loadLeads();
        },
        error: (error: HttpErrorResponse) => {
          this.followUpError.set(readHttpError(error));
          this.isSaving.set(false);
        },
      });
  }

  updateStatus(lead: LeadSummary, status: LeadStatus, event?: Event): void {
    event?.stopPropagation();
    this.leadService.updateStatus(lead.id, status, null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.loadLeads(),
        error: (error: HttpErrorResponse) => this.errorMessage.set(readHttpError(error)),
      });
  }

  openQuotation(lead: LeadSummary | Lead, event?: Event): void {
    event?.stopPropagation();
    if (lead.quotation?.id) {
      void this.router.navigate(['/quotations', lead.quotation.id]);
    }
  }

  convertToQuotation(lead: LeadSummary | Lead, event?: Event): void {
    event?.stopPropagation();
    if (this.convertingLeadId() !== null) return;

    this.convertingLeadId.set(lead.id);
    this.errorMessage.set(null);
    this.leadService.convertToQuotation(lead.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.convertingLeadId.set(null);
          this.selectedLead.set(result.lead);
          this.loadLeads();
          if (result.quotation?.id) {
            void this.router.navigate(['/quotations', result.quotation.id]);
          }
        },
        error: (error: HttpErrorResponse) => {
          this.convertingLeadId.set(null);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  formatMoney(value: number): string {
    return formatCurrency(value);
  }

  formatLeadDate(value: string | null): string {
    return formatDate(value);
  }

  label(value: string | null | undefined): string {
    return labelize(value);
  }

  stageTitle(status: LeadStatus): string {
    return this.label(status);
  }

  private fetchLead(leadId: number, onSuccess: (lead: Lead) => void): void {
    if (this.isFetching()) return;
    this.isFetching.set(true);
    this.leadService.getLead(leadId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (lead) => {
          this.isFetching.set(false);
          onSuccess(lead);
        },
        error: (error: HttpErrorResponse) => {
          this.isFetching.set(false);
          this.errorMessage.set(readHttpError(error));
        },
      });
  }

  private currentFilters(): LeadListFilters {
    return {
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
      status: this.status(),
      source: this.source(),
      priority: this.priority(),
      assignedTo: this.assignedTo(),
      isActive: true,
      sortBy: 'updatedAt',
      sortOrder: 'desc',
    };
  }

  private applyLeadList(result: LeadListResponse): void {
    this.leads.set(result.items);
    this.totalItems.set(result.pagination.totalItems);
    this.totalPages.set(Math.max(1, result.pagination.totalPages));
  }

  private onSaveSuccess(): void {
    this.isSaving.set(false);
    this.closeForm();
    this.loadLeads();
  }

  private isLeadStatus(value: string): value is LeadStatus {
    return value === 'new' || value === 'contacted' || value === 'qualified' || value === 'lost' || value === 'converted';
  }

  private isLeadSource(value: string): value is LeadSource {
    return value === 'website' || value === 'referral' || value === 'cold_call' || value === 'email' || value === 'social_media' || value === 'exhibition' || value === 'other';
  }
}
