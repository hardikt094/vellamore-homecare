import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Home, LogOut } from 'lucide-react';
import { useAuthStore } from '../features/auth/auth-store';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { ListPage } from '../features/requests/pages/ListPage';
import { NewRequestPage } from '../features/requests/pages/NewRequestPage';
import { DetailPage } from '../features/requests/pages/DetailPage';
import { Button } from '../components/ui';

function RequireAuth() {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Hides homeowner-only pages from staff. The API enforces the same rule. */
function RequireHomeowner() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== 'HOMEOWNER') return <Navigate to="/requests" replace />;
  return <Outlet />;
}

function Layout() {
  const { user, signOut } = useAuthStore();
  const queryClient = useQueryClient();

  const handleSignOut = () => {
    signOut();
    queryClient.clear();
  };

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to main content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/requests" className="flex items-center gap-2 rounded font-bold text-slate-900">
            <span className="rounded-lg bg-brand-600 p-1.5 text-white">
              <Home className="size-5" aria-hidden="true" />
            </span>
            Vellamore
          </Link>
          <div className="flex items-center gap-3">
            <p className="text-sm text-slate-700">
              <span className="font-semibold">{user?.name}</span>
              <span className="text-slate-500">
                {' '}
                · {user?.role === 'STAFF' ? 'Staff' : 'Homeowner'}
              </span>
            </p>
            <Button variant="ghost" onClick={handleSignOut}>
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/requests" element={<ListPage />} />
          <Route element={<RequireHomeowner />}>
            <Route path="/requests/new" element={<NewRequestPage />} />
          </Route>
          <Route path="/requests/:id" element={<DetailPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/requests" replace />} />
    </Routes>
  );
}
