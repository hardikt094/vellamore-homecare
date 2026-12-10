import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from './auth-store';

/** Ends the session and drops cached data, so the next user never sees the previous user's requests. */
export function useSignOut() {
  const signOut = useAuthStore((s) => s.signOut);
  const queryClient = useQueryClient();
  return useCallback(() => {
    signOut();
    queryClient.clear();
  }, [signOut, queryClient]);
}
