import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { RequestDetailDto, RequestListResponse, RequestSummaryDto } from '@vellamore/shared';
import { alice, mockApi, renderPage, staff } from '../../../test/utils';
import { ListPage } from './ListPage';
import { DetailPage } from './DetailPage';

const summary: RequestSummaryDto = {
  id: 'r1',
  title: 'Kitchen tap is leaking',
  priority: 'HIGH',
  status: 'NEW',
  householdName: '12 Maple Street',
  createdBy: { id: alice.id, name: alice.name, role: 'HOMEOWNER' },
  createdAt: '2026-12-10T08:00:00.000Z',
  updatedAt: '2026-12-10T08:00:00.000Z',
};

/** A list response; by default everything fits on one page. */
function listBody(
  requests: RequestSummaryDto[],
  page: Partial<Omit<RequestListResponse, 'requests'>> = {},
): RequestListResponse {
  return { requests, page: 1, pageSize: 20, total: requests.length, totalPages: 1, ...page };
}

/** `count` distinct summaries, for pages of results. */
const many = (count: number, offset = 0) =>
  Array.from({ length: count }, (_, i) => ({
    ...summary,
    id: `r${offset + i + 1}`,
    title: `Request ${offset + i + 1}`,
  }));

const detail: RequestDetailDto = {
  ...summary,
  description: 'The cold tap drips constantly.',
  history: [
    {
      id: 'e1',
      fromStatus: null,
      toStatus: 'NEW',
      actor: summary.createdBy,
      createdAt: summary.createdAt,
    },
  ],
};

describe('ListPage', () => {
  it('shows an empty state with a call to action for a new homeowner', async () => {
    mockApi({ 'GET /api/requests': { body: listBody([]) } });
    renderPage(<ListPage />, { path: '/requests', url: '/requests', user: alice });

    expect(screen.getByRole('status')).toHaveTextContent('Loading requests');
    expect(await screen.findByText('No requests yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create your first request' })).toBeInTheDocument();
  });

  it('shows an error with a retry button when loading fails', async () => {
    mockApi({
      'GET /api/requests': {
        status: 500,
        body: { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } },
      },
    });
    renderPage(<ListPage />, { path: '/requests', url: '/requests', user: alice });

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load requests");
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('applies the status filter from the URL and lets the user change it', async () => {
    const fetchMock = mockApi({
      'GET /api/requests?status=NEW': { body: listBody([summary]) },
      'GET /api/requests': { body: listBody([summary]) },
    });
    renderPage(<ListPage />, { path: '/requests', url: '/requests?status=NEW', user: staff });

    expect(await screen.findByText('Kitchen tap is leaking')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(fetchMock).toHaveBeenLastCalledWith('/api/requests', expect.anything());
  });

  it('hides the New request button from staff', async () => {
    mockApi({ 'GET /api/requests': { body: listBody([summary]) } });
    renderPage(<ListPage />, { path: '/requests', url: '/requests', user: staff });

    expect(await screen.findByRole('heading', { name: 'All requests' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /New request/ })).not.toBeInTheDocument();
  });
});

describe('ListPage pagination', () => {
  it('hides the page controls when everything fits on one page', async () => {
    mockApi({ 'GET /api/requests': { body: listBody([summary]) } });
    renderPage(<ListPage />, { path: '/requests', url: '/requests', user: staff });

    expect(await screen.findByText('Kitchen tap is leaking')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Pagination' })).not.toBeInTheDocument();
    expect(screen.getByText('Showing 1–1 of 1 requests')).toBeInTheDocument();
  });

  it('moves to the next page, loads it, and returns focus to the heading', async () => {
    const fetchMock = mockApi({
      'GET /api/requests': { body: listBody(many(20), { total: 45, totalPages: 3 }) },
      'GET /api/requests?page=2': {
        body: listBody(many(20, 20), { page: 2, total: 45, totalPages: 3 }),
      },
    });
    renderPage(<ListPage />, { path: '/requests', url: '/requests', user: staff });

    const nav = await screen.findByRole('navigation', { name: 'Pagination' });
    expect(nav).toHaveTextContent('Page 1 of 3');
    expect(screen.getByText('Previous').closest('[aria-disabled="true"]')).not.toBeNull();
    expect(screen.getByText('Showing 1–20 of 45 requests')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: 'Next' }));

    expect(await screen.findByText('Request 21')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith('/api/requests?page=2', expect.anything());
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toHaveTextContent('Page 2 of 3');
    expect(screen.getByText('Showing 21–40 of 45 requests')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Previous' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'All requests' })).toHaveFocus();
  });

  it('disables Next on the last page', async () => {
    mockApi({
      'GET /api/requests?page=3': {
        body: listBody(many(5, 40), { page: 3, total: 45, totalPages: 3 }),
      },
    });
    renderPage(<ListPage />, { path: '/requests', url: '/requests?page=3', user: staff });

    expect(await screen.findByText('Request 41')).toBeInTheDocument();
    expect(screen.getByText('Next').closest('[aria-disabled="true"]')).not.toBeNull();
    expect(screen.getByText('Showing 41–45 of 45 requests')).toBeInTheDocument();
  });

  it('starts again at page 1 when the filter changes', async () => {
    const fetchMock = mockApi({
      'GET /api/requests?status=NEW&page=2': {
        body: listBody(many(5, 20), { page: 2, total: 25, totalPages: 2 }),
      },
      'GET /api/requests': { body: listBody([summary]) },
    });
    renderPage(<ListPage />, {
      path: '/requests',
      url: '/requests?status=NEW&page=2',
      user: staff,
    });

    expect(await screen.findByText('Request 21')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'All' }));

    expect(await screen.findByText('Kitchen tap is leaking')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith('/api/requests', expect.anything());
  });

  it('shows the last page when the link points past the end', async () => {
    const fetchMock = mockApi({
      'GET /api/requests?page=9': { body: listBody([], { page: 9, total: 25, totalPages: 2 }) },
      'GET /api/requests?page=2': {
        body: listBody(many(5, 20), { page: 2, total: 25, totalPages: 2 }),
      },
    });
    renderPage(<ListPage />, { path: '/requests', url: '/requests?page=9', user: staff });

    expect(await screen.findByText('Request 21')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith('/api/requests?page=2', expect.anything());
  });
});

describe('DetailPage', () => {
  it('lets staff move the request to the next status', async () => {
    // Stateful fake server: after the PATCH, later GETs return the new status.
    let current: RequestDetailDto = detail;
    mockApi({
      'GET /api/requests/r1': { body: () => ({ request: current }) },
      'PATCH /api/requests/r1/status': {
        body: () => {
          current = { ...detail, status: 'IN_PROGRESS' };
          return { request: current };
        },
      },
    });
    renderPage(<DetailPage />, { path: '/requests/:id', url: '/requests/r1', user: staff });

    const action = await screen.findByRole('button', { name: /move to In progress/ });
    await userEvent.click(action);
    expect(await screen.findByRole('button', { name: 'Mark as Complete' })).toBeInTheDocument();
  });

  it('shows homeowners the history but no status controls', async () => {
    mockApi({ 'GET /api/requests/r1': { body: { request: detail } } });
    renderPage(<DetailPage />, { path: '/requests/:id', url: '/requests/r1', user: alice });

    expect(await screen.findByText('Request submitted as New')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /In progress|Complete/ })).not.toBeInTheDocument();
  });

  it('shows a not-found message for a request the user cannot access', async () => {
    mockApi({
      'GET /api/requests/other': {
        status: 404,
        body: { error: { code: 'NOT_FOUND', message: 'Request not found.' } },
      },
    });
    renderPage(<DetailPage />, { path: '/requests/:id', url: '/requests/other', user: alice });

    expect(await screen.findByRole('alert')).toHaveTextContent('Request not found');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });
});
