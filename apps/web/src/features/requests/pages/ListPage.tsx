import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChevronRight, Plus } from 'lucide-react';
import { STATUS_LABELS, STATUSES, type Status } from '@vellamore/shared';
import { useAuthStore } from '../../auth/auth-store';
import { Card, EmptyState, ErrorState, LoadingState, PageHeading } from '../../../components/ui';
import { formatDateTime } from '../../../lib/format';
import { useRequests } from '../api';
import { PriorityBadge, StatusBadge } from '../components/badges';
import { Pagination } from '../components/Pagination';
import { StatusFilter } from '../components/StatusFilter';

function parseStatus(value: string | null): Status | undefined {
  return STATUSES.find((s) => s === value);
}

/** A page number from the URL. Anything that is not a whole number of 1 or more means page 1. */
function parsePage(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/** The query string for a filter and page. Page 1 is left out to keep URLs short. */
function listSearch(status: Status | undefined, page: number): string {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (page > 1) params.set('page', String(page));
  const query = params.toString();
  return query ? `?${query}` : '?';
}

const newRequestLinkClass =
  'inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700';

export function ListPage() {
  const isStaff = useAuthStore((s) => s.user?.role === 'STAFF');
  // The filter and page live in the URL, so they survive reloads and work with the back button.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get('status'));
  const page = parsePage(searchParams.get('page'));
  const { data, isPending, isError, error, refetch, isFetching } = useRequests(status, page);
  // Changes only when the user moves between pages, to send focus back to the heading.
  const [pageVisits, setPageVisits] = useState(0);

  // A changed filter starts again at page 1.
  const setStatus = (next: Status | undefined) =>
    setSearchParams(listSearch(next, 1), { replace: true });

  // The URL asked for a page past the end (for example, requests were completed since the
  // link was made): show the last page that exists instead.
  const lastPage = data?.totalPages;
  useEffect(() => {
    if (lastPage !== undefined && page > lastPage) {
      setSearchParams(listSearch(status, lastPage), { replace: true });
    }
  }, [lastPage, page, status, setSearchParams]);

  const firstShown = data ? (data.page - 1) * data.pageSize + 1 : 0;
  const lastShown = data ? firstShown + data.requests.length - 1 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <PageHeading focusKey={pageVisits}>
            {isStaff ? 'All requests' : 'My requests'}
          </PageHeading>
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
        ) : data.requests.length === 0 ? (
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
            {data.requests.map((request) => (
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

      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          hrefFor={(target) => listSearch(status, target)}
          onNavigate={() => setPageVisits((count) => count + 1)}
        />
      )}

      {/* Announce result counts to screen readers when the filter or page changes. */}
      <p aria-live="polite" className="sr-only">
        {data && !isPending && data.total > 0
          ? `Showing ${firstShown}–${lastShown} of ${data.total} requests`
          : ''}
      </p>
    </div>
  );
}
