import { Link, useSearchParams } from 'react-router';
import { ChevronRight, Plus } from 'lucide-react';
import { STATUS_LABELS, STATUSES, type Status } from '@vellamore/shared';
import { useAuthStore } from '../../auth/auth-store';
import { Card, EmptyState, ErrorState, LoadingState, PageHeading } from '../../../components/ui';
import { formatDateTime } from '../../../lib/format';
import { useRequests } from '../api';
import { PriorityBadge, StatusBadge } from '../components/badges';
import { StatusFilter } from '../components/StatusFilter';

function parseStatus(value: string | null): Status | undefined {
  return STATUSES.find((s) => s === value);
}

const newRequestLinkClass =
  'inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700';

export function ListPage() {
  const isStaff = useAuthStore((s) => s.user?.role === 'STAFF');
  // The filter lives in the URL, so it survives reloads and works with the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get('status'));
  const { data: requests, isPending, isError, error, refetch, isFetching } = useRequests(status);

  const setStatus = (next: Status | undefined) =>
    setSearchParams(next ? { status: next } : {}, { replace: true });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <PageHeading>{isStaff ? 'All requests' : 'My requests'}</PageHeading>
          <p className="mt-1 text-slate-600">
            {isStaff
              ? 'Review requests from every household and move them forward.'
              : 'Ask for help with your home and follow progress.'}
          </p>
        </div>
        {!isStaff && (
          <Link to="/requests/new" className={newRequestLinkClass}>
            <Plus className="size-4" aria-hidden="true" />
            New request
          </Link>
        )}
      </div>

      <StatusFilter value={status} onChange={setStatus} />

      <Card>
        {isPending ? (
          <LoadingState label="Loading requests…" />
        ) : isError ? (
          <ErrorState
            title="We couldn't load requests"
            message={error.message}
            onRetry={() => void refetch()}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            title={
              status ? `No ${STATUS_LABELS[status].toLowerCase()} requests` : 'No requests yet'
            }
          >
            {!status && !isStaff && (
              <>
                <p className="text-slate-600">When you need help with your home, start here.</p>
                <Link to="/requests/new" className={newRequestLinkClass}>
                  Create your first request
                </Link>
              </>
            )}
            {status && (
              <button
                type="button"
                onClick={() => setStatus(undefined)}
                className="font-medium text-brand-700 underline"
              >
                Show all requests
              </button>
            )}
          </EmptyState>
        ) : (
          <ul aria-busy={isFetching} className="divide-y divide-slate-200">
            {requests.map((request) => (
              <li key={request.id}>
                <Link
                  to={`/requests/${request.id}`}
                  className="flex items-center gap-4 p-4 hover:bg-slate-50 sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="truncate font-semibold text-slate-900">{request.title}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={request.status} />
                      <PriorityBadge priority={request.priority} />
                    </div>
                    <p className="text-sm text-slate-600">
                      {isStaff && <>{request.householdName} · </>}
                      Submitted {formatDateTime(request.createdAt)}
                    </p>
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Announce result counts to screen readers when the filter changes. */}
      <p aria-live="polite" className="sr-only">
        {requests && !isPending ? `${requests.length} requests shown` : ''}
      </p>
    </div>
  );
}
