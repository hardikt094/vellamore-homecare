import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';
import type { PublicUser } from '@vellamore/shared';
import { useAuthStore } from '../features/auth/auth-store';

export const alice: PublicUser = {
  id: 'u-alice',
  email: 'alice@example.com',
  name: 'Alice Morgan',
  role: 'HOMEOWNER',
  householdId: 'h-maple',
};

export const staff: PublicUser = {
  id: 'u-staff',
  email: 'staff@example.com',
  name: 'Sam Patel',
  role: 'STAFF',
  householdId: null,
};

/**
 * Replaces fetch with a handler that maps "METHOD /path" to a JSON response.
 * A body can be a function, so a test can keep server-side state between calls.
 */
export function mockApi(routes: Record<string, { status?: number; body: unknown }>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const key = `${init?.method ?? 'GET'} ${url.pathname}${url.search}`;
    const route = routes[key];
    if (!route) throw new Error(`Unmocked API call: ${key}`);
    const body = typeof route.body === 'function' ? (route.body as () => unknown)() : route.body;
    return new Response(JSON.stringify(body), {
      status: route.status ?? 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export function renderPage(
  element: ReactElement,
  { path, url, user }: { path: string; url: string; user: PublicUser },
) {
  useAuthStore.setState({ token: 'test-token', user });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path={path} element={element} />
          <Route path="*" element={<p>Navigated away</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
