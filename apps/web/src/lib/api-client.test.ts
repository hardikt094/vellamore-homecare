import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '../features/auth/auth-store';
import { alice, staff } from '../test/utils';
import { api, ApiError } from './api-client';
import { queryClient } from './query-client';

const CACHED_KEY = ['requests', 'list', 'ALL'];

function reply401() {
  return new Response(
    JSON.stringify({ error: { code: 'UNAUTHENTICATED', message: 'Session expired.' } }),
    { status: 401, headers: { 'Content-Type': 'application/json' } },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  useAuthStore.setState({ token: null, user: null });
  queryClient.clear();
});

describe('api client session handling', () => {
  it('signs out and clears cached data when the session is rejected', async () => {
    useAuthStore.setState({ token: 'alice-token', user: alice });
    queryClient.setQueryData(CACHED_KEY, [{ id: 'alice-request' }]);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => reply401()),
    );

    await expect(api('/requests')).rejects.toBeInstanceOf(ApiError);

    expect(useAuthStore.getState().token).toBeNull();
    expect(queryClient.getQueryData(CACHED_KEY)).toBeUndefined();
  });

  it('does not sign out a user who signed in while an older call was in flight', async () => {
    useAuthStore.setState({ token: 'alice-token', user: alice });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        // Alice's session ends and staff signs in before the old reply arrives.
        useAuthStore.setState({ token: 'staff-token', user: staff });
        queryClient.setQueryData(CACHED_KEY, [{ id: 'staff-request' }]);
        return reply401();
      }),
    );

    await expect(api('/requests')).rejects.toBeInstanceOf(ApiError);

    expect(useAuthStore.getState().token).toBe('staff-token');
    expect(queryClient.getQueryData(CACHED_KEY)).toEqual([{ id: 'staff-request' }]);
  });

  it('clears cached data when a different user signs in', () => {
    useAuthStore.setState({ token: 'alice-token', user: alice });
    queryClient.setQueryData(CACHED_KEY, [{ id: 'alice-request' }]);

    useAuthStore.getState().signIn('staff-token', staff);

    expect(queryClient.getQueryData(CACHED_KEY)).toBeUndefined();
  });
});
