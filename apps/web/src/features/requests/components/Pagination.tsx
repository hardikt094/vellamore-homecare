import { Link } from 'react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const linkClass =
  'inline-flex min-h-11 items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium ring-1 ring-inset';
const enabledClass = `${linkClass} bg-white text-slate-700 ring-slate-300 hover:bg-slate-50`;
const disabledClass = `${linkClass} cursor-not-allowed bg-slate-50 text-slate-400 ring-slate-200`;

/**
 * Previous and Next links for a paged list. They are real links, so the page is in the URL
 * and the back button works. Hidden when everything fits on one page.
 */
export function Pagination({
  page,
  totalPages,
  hrefFor,
  onNavigate,
}: {
  page: number;
  totalPages: number;
  /** The link target (a query string) for a page number. */
  hrefFor: (page: number) => string;
  onNavigate: () => void;
}) {
  if (totalPages <= 1) return null;

  const step = (target: number, label: string, icon: 'previous' | 'next') => {
    const content =
      icon === 'previous' ? (
        <>
          <ChevronLeft className="size-4" aria-hidden="true" />
          {label}
        </>
      ) : (
        <>
          {label}
          <ChevronRight className="size-4" aria-hidden="true" />
        </>
      );
    if (target < 1 || target > totalPages) {
      return (
        <span aria-disabled="true" className={disabledClass}>
          {content}
        </span>
      );
    }
    return (
      <Link to={hrefFor(target)} onClick={onNavigate} className={enabledClass}>
        {content}
      </Link>
    );
  };

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      {step(page - 1, 'Previous', 'previous')}
      <p className="text-sm text-slate-700">
        Page {page} of {totalPages}
      </p>
      {step(page + 1, 'Next', 'next')}
    </nav>
  );
}
