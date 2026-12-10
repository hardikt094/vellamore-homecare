import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import type { PublicUser } from '@vellamore/shared';
import { AppLayout } from '../components/layout/AppLayout';
import { useAuthStore } from '../features/auth/auth-store';
import { queryClient as appQueryClient } from '../lib/query-client';
import { alice, staff } from '../test/utils';
import { GuestOnly, RequireAuth, RequireHomeowner } from './guards';

function renderAt(url: string, user: PublicUser | null, queryClient = new QueryClient()) {
  useAuthStore.setState({ token: user ? 'test-token' : null, user });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/login" element={<p>Sign-in page</p>} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/requests" element={<p>Requests page</p>} />
              <Route element={<RequireHomeowner />}>
                <Route path="/requests/new" element={<p>New request page</p>} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AppLayout and AppHeader', () => {
  it('shows the skip link, the signed-in user, and the page in the main region', () => {
    renderAt('/requests', alice);

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main',
    );
    expect(screen.getByRole('banner')).toHaveTextContent('Alice Morgan');
    expect(screen.getByRole('banner')).toHaveTextContent('Homeowner');
    expect(screen.getByRole('main')).toHaveTextContent('Requests page');
  });

  it('labels staff users as Staff', () => {
    renderAt('/requests', staff);
    expect(screen.getByRole('banner')).toHaveTextContent('Sam Patel · Staff');
  });

  it('signing out ends the session, clears cached data, and returns to sign-in', async () => {
    renderAt('/requests', alice, appQueryClient);
    appQueryClient.setQueryData(['requests', 'list', 'ALL'], [{ id: 'cached' }]);

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(useAuthStore.getState().token).toBeNull();
    expect(appQueryClient.getQueryData(['requests', 'list', 'ALL'])).toBeUndefined();
    expect(await screen.findByText('Sign-in page')).toBeInTheDocument();
  });
});

describe('route guards', () => {
  it('sends signed-out visitors to sign-in', () => {
    renderAt('/requests', null);
    expect(screen.getByText('Sign-in page')).toBeInTheDocument();
  });

  it('sends signed-in users away from sign-in', () => {
    renderAt('/login', alice);
    expect(screen.getByText('Requests page')).toBeInTheDocument();
  });

  it('keeps staff out of the new request page', () => {
    renderAt('/requests/new', staff);
    expect(screen.getByText('Requests page')).toBeInTheDocument();
  });

  it('lets homeowners open the new request page', () => {
    renderAt('/requests/new', alice);
    expect(screen.getByText('New request page')).toBeInTheDocument();
  });
});
