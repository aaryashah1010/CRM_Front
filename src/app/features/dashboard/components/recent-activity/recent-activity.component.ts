import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';

import { ActivityEntry } from '../../models/dashboard.model';

type ActivityTone = 'create' | 'update' | 'delete' | 'auth' | 'default';

interface ActivityView {
  readonly entry: ActivityEntry;
  readonly title: string;
  readonly description: string;
  readonly tone: ActivityTone;
  readonly dotClass: string;
  readonly relativeTime: string;
}

const RELATIVE_THRESHOLDS: ReadonlyArray<{ ms: number; format: (ms: number) => string }> = [
  { ms: 60 * 1000,                format: () => 'just now' },
  { ms: 60 * 60 * 1000,           format: (ms) => `${Math.floor(ms / (60 * 1000))} min ago` },
  { ms: 24 * 60 * 60 * 1000,      format: (ms) => `${Math.floor(ms / (60 * 60 * 1000))} hr ago` },
  { ms: 7 * 24 * 60 * 60 * 1000,  format: (ms) => `${Math.floor(ms / (24 * 60 * 60 * 1000))} days ago` },
];

@Component({
  selector: 'app-recent-activity',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './recent-activity.component.html',
  styleUrl: './recent-activity.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecentActivityComponent {
  private readonly entriesState = signal<ReadonlyArray<ActivityEntry>>([]);

  @Input({ required: true })
  set entries(value: ReadonlyArray<ActivityEntry> | null | undefined) {
    this.entriesState.set(value ?? []);
  }

  @Input() loading = false;

  readonly views = computed<ReadonlyArray<ActivityView>>(() =>
    this.entriesState().map((entry) => buildView(entry))
  );

  readonly hasData = computed(() => this.entriesState().length > 0);
}

const toneFor = (action: string | null | undefined): ActivityTone => {
  const normalized = (action ?? '').toLowerCase();
  if (normalized.includes('delete') || normalized.includes('remove')) return 'delete';
  if (normalized.includes('create') || normalized.includes('insert')) return 'create';
  if (normalized.includes('update') || normalized.includes('edit') || normalized.includes('patch')) return 'update';
  if (normalized.includes('login') || normalized.includes('logout') || normalized.includes('auth')) return 'auth';
  return 'default';
};

const dotClassFor = (tone: ActivityTone): string => {
  switch (tone) {
    case 'create': return 'bg-green-500';
    case 'delete': return 'bg-error';
    case 'update': return 'bg-primary';
    case 'auth':   return 'bg-secondary';
    default:       return 'bg-outline-variant';
  }
};

const humanize = (raw: string | null | undefined): string => {
  if (!raw) return '';
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const buildView = (entry: ActivityEntry): ActivityView => {
  const tone = toneFor(entry.action);
  return {
    entry,
    title: `${humanize(entry.entityType)} ${humanize(entry.action)}`.trim(),
    description: buildDescription(entry),
    tone,
    dotClass: dotClassFor(tone),
    relativeTime: relativeTimeFrom(entry.createdAt),
  };
};

const buildDescription = (entry: ActivityEntry): string => {
  const reference = entry.entityId !== null ? `#${entry.entityId}` : '';
  const actor = entry.actor?.fullName ?? entry.actor?.username ?? 'system';
  const parts = [reference, `by ${actor}`].filter(Boolean);
  return parts.join(' ').trim();
};

const relativeTimeFrom = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';

  const diff = Date.now() - ts;
  if (diff < 0) return 'just now';

  for (const threshold of RELATIVE_THRESHOLDS) {
    if (diff < threshold.ms) return threshold.format(diff);
  }

  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  return `${days} days ago`;
};
