import clsx from 'clsx';
import { Home } from 'lucide-react';

/** The Vellamore house mark. Decorative: pair it with visible text. */
export function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span className={clsx('rounded-lg bg-brand-600 text-white', size === 'sm' ? 'p-1.5' : 'p-2')}>
      <Home className={size === 'sm' ? 'size-5' : 'size-6'} aria-hidden="true" />
    </span>
  );
}
