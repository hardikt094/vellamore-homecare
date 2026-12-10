import { QueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../features/auth/auth-store';
import { ApiError } from './api-client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      // Do not retry errors the user cannot fix by retrying (not found, forbidden, and so on).
      retry: (count, error) =>
        count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
});

/**
 * Cached data belongs to the signed-in user. Whenever that user changes (sign-out, an expired
 * session, or a different account signing in), drop the cache so nobody sees another user's data.
 */
useAuthStore.subscribe((state, previous) => {
  if (state.user?.id !== previous.user?.id) queryClient.clear();
});
