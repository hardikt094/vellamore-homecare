import { useEffect, useRef, type ReactNode } from 'react';

/** Page heading that receives focus on mount, so screen readers announce page changes. */
export function PageHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <h1 ref={ref} tabIndex={-1} className="text-2xl font-bold text-slate-900 outline-none">
      {children}
    </h1>
  );
}
