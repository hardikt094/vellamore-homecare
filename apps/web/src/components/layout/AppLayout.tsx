import { Outlet } from 'react-router';
import { AppHeader } from './AppHeader';
import { SkipLink } from './SkipLink';

/** Shell for signed-in pages: skip link, header, and the page content. */
export function AppLayout() {
  return (
    <div className="min-h-screen">
      <SkipLink targetId="main" />
      <AppHeader />
      <main id="main" className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
