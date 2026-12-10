import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthStore } from '../features/auth/auth-store';

/** Signed-in pages. Remembers where the user was going so sign-in can return there. */
export function RequireAuth() {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Homeowner-only pages. A UI convenience: the API enforces the same rule. */
export function RequireHomeowner() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== 'HOMEOWNER') return <Navigate to="/requests" replace />;
  return <Outlet />;
}

/** Sign-in and register pages: a signed-in user goes straight to their requests. */
export function GuestOnly() {
  const token = useAuthStore((s) => s.token);
  if (token) return <Navigate to="/requests" replace />;
  return <Outlet />;
}
