import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Page heading that receives focus on mount, so screen readers announce page changes.
 * Changing `focusKey` moves focus back to it, for in-page navigation such as pagination.
 */
export function PageHeading({ children, focusKey }: { children: ReactNode; focusKey?: unknown }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, [focusKey]);
  return (
    <h1 ref={ref} tabIndex={-1} className="text-2xl font-bold text-slate-900 outline-none">
      {children}
    </h1>
  );
}
