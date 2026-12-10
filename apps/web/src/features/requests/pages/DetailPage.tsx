import { Link, useParams } from 'react-router';
import { ArrowLeft, Check, CircleDot } from 'lucide-react';
import { toast } from 'sonner';
import clsx from 'clsx';
import { nextStatus, STATUS_LABELS, STATUSES, type RequestDetailDto } from '@vellamore/shared';
import { useAuthStore } from '../../auth/auth-store';
import { Button, Card, ErrorState, LoadingState, PageHeading } from '../../../components/ui';
import { ApiError } from '../../../lib/api-client';
import { formatDateTime } from '../../../lib/format';
import { useRequest, useUpdateStatus } from '../api';
import { PriorityBadge, StatusBadge } from '../components/badges';

const ACTION_LABELS = {
  IN_PROGRESS: 'Start work (move to In progress)',
  COMPLETE: 'Mark as Complete',
} as const;

function StatusProgress({ current }: { current: RequestDetailDto['status'] }) {
  const currentIndex = STATUSES.indexOf(current);
  return (
    <ol aria-label="Request progress" className="flex flex-col gap-2 sm:flex-row sm:gap-0">
      {STATUSES.map((status, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <li key={status} className="flex flex-1 items-center gap-2">
            <span
              className={clsx(
                'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                done && 'bg-brand-600 text-white',
                active && 'bg-brand-100 text-brand-800 ring-2 ring-brand-600',
                !done && !active && 'bg-slate-100 text-slate-500',
              )}
              aria-hidden="true"
            >
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            <span
              className={clsx(
                'text-sm',
                active ? 'font-semibold text-slate-900' : 'text-slate-600',
              )}
            >
              {STATUS_LABELS[status]}
              <span className="sr-only">
                {done ? ' (done)' : active ? ' (current step)' : ' (not started)'}
              </span>
            </span>
            {index < STATUSES.length - 1 && (
              <span className="mx-3 hidden h-px flex-1 bg-slate-300 sm:block" aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function StaffActions({ request }: { request: RequestDetailDto }) {
  const updateStatus = useUpdateStatus(request.id);
  const next = nextStatus(request.status);

  if (!next) {
    return (
      <p className="text-sm text-slate-600">This request is complete. No further action needed.</p>
    );
  }

  return (
    <Button
      loading={updateStatus.isPending}
      onClick={() =>
        updateStatus.mutate(next, {
          onSuccess: () => toast.success(`Status changed to ${STATUS_LABELS[next]}.`),
          onError: (error) =>
            toast.error(error instanceof ApiError ? error.message : 'Could not update the status.'),
        })
      }
    >
      {ACTION_LABELS[next as keyof typeof ACTION_LABELS]}
    </Button>
  );
}

export function DetailPage() {
  const { id = '' } = useParams();
  const isStaff = useAuthStore((s) => s.user?.role === 'STAFF');
  const { data: request, isPending, isError, error, refetch } = useRequest(id);

  const back = (
    <Link
      to="/requests"
      className="inline-flex items-center gap-1 rounded text-sm font-medium text-brand-700"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back to {isStaff ? 'all requests' : 'my requests'}
    </Link>
  );

  if (isPending) {
    return (
      <div className="space-y-6">
        {back}
        <Card>
          <LoadingState label="Loading request…" />
        </Card>
      </div>
    );
  }

  if (isError) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="space-y-6">
        {back}
        <Card>
          <ErrorState
            title={notFound ? 'Request not found' : "We couldn't load this request"}
            message={
              notFound
                ? 'It may have been removed, or you may not have access to it.'
                : error.message
            }
            onRetry={notFound ? undefined : () => void refetch()}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {back}

      <div className="space-y-3">
        <PageHeading>{request.title}</PageHeading>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} />
          <PriorityBadge priority={request.priority} />
        </div>
      </div>

      <Card className="space-y-6 p-5 sm:p-6">
        <StatusProgress current={request.status} />
        {isStaff && (
          <div className="border-t border-slate-200 pt-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-800">Staff action</h2>
            <StaffActions request={request} />
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Details</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <dt className="text-sm font-medium text-slate-600">Description</dt>
            <dd className="mt-1 whitespace-pre-wrap text-slate-900">{request.description}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-600">Home</dt>
            <dd className="mt-1 text-slate-900">{request.householdName}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-600">Submitted by</dt>
            <dd className="mt-1 text-slate-900">
              {request.createdBy.name} on {formatDateTime(request.createdAt)}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">History</h2>
        <ol className="mt-4 space-y-4">
          {request.history.map((event) => (
            <li key={event.id} className="flex gap-3">
              <CircleDot className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden="true" />
              <div>
                <p className="text-slate-900">
                  {event.fromStatus === null ? (
                    <>Request submitted as {STATUS_LABELS[event.toStatus]}</>
                  ) : (
                    <>
                      Moved from {STATUS_LABELS[event.fromStatus]} to{' '}
                      <strong>{STATUS_LABELS[event.toStatus]}</strong>
                    </>
                  )}
                </p>
                <p className="text-sm text-slate-600">
                  By {event.actor.name} ({event.actor.role === 'STAFF' ? 'Staff' : 'Homeowner'}) ·{' '}
                  <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
