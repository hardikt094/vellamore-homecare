import { Link } from 'react-router';
import { LogOut } from 'lucide-react';
import { useAuthStore } from '../../features/auth/auth-store';
import { useSignOut } from '../../features/auth/use-sign-out';
import { Button } from '../ui';
import { BrandLogo } from './BrandLogo';

export function AppHeader() {
  const user = useAuthStore((s) => s.user);
  const signOut = useSignOut();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/requests" className="flex items-center gap-2 rounded font-bold text-slate-900">
          <BrandLogo size="sm" />
          Vellamore
        </Link>
        {user && (
          <div className="flex items-center gap-3">
            <p className="text-sm text-slate-700">
              <span className="font-semibold">{user.name}</span>
              <span className="text-slate-500">
                {' '}
                · {user.role === 'STAFF' ? 'Staff' : 'Homeowner'}
              </span>
            </p>
            <Button variant="ghost" onClick={signOut}>
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
