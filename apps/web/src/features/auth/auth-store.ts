import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { PublicUser } from '@vellamore/shared';

interface AuthState {
  token: string | null;
  user: PublicUser | null;
  signIn: (token: string, user: PublicUser) => void;
  signOut: () => void;
}

/**
 * The session lives in sessionStorage: it survives a page reload but ends when the tab closes.
 * Tradeoff: readable by scripts on the page. Production would use an httpOnly cookie.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: (token, user) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    { name: 'vellamore-session', storage: createJSONStorage(() => sessionStorage) },
  ),
);
