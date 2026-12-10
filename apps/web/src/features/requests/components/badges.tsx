import clsx from 'clsx';
import { PRIORITY_LABELS, STATUS_LABELS, type Priority, type Status } from '@vellamore/shared';

const statusStyles: Record<Status, string> = {
  NEW: 'bg-sky-50 text-sky-800 ring-sky-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-800 ring-amber-200',
  COMPLETE: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

const priorityStyles: Record<Priority, string> = {
  LOW: 'bg-slate-100 text-slate-700 ring-slate-200',
  MEDIUM: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
  HIGH: 'bg-orange-50 text-orange-800 ring-orange-200',
  URGENT: 'bg-red-50 text-red-800 ring-red-200',
};

const base =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset';

// Badges always include text, so meaning never relies on color alone.
export function StatusBadge({ status }: { status: Status }) {
  return <span className={clsx(base, statusStyles[status])}>{STATUS_LABELS[status]}</span>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={clsx(base, priorityStyles[priority])}>
      {PRIORITY_LABELS[priority]} priority
    </span>
  );
}
