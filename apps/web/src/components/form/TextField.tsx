import type { InputHTMLAttributes } from 'react';
import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';
import clsx from 'clsx';

/**
 * Labeled input wired to React Hook Form, with an optional hint and an error
 * linked through aria-describedby and announced with role="alert".
 */
export function TextField({
  id,
  label,
  hint,
  error,
  registration,
  ...inputProps
}: {
  id: string;
  label: string;
  hint?: string;
  error?: FieldError;
  registration: UseFormRegisterReturn;
} & InputHTMLAttributes<HTMLInputElement>) {
  const describedBy = clsx(hint && `${id}-hint`, error && `${id}-error`) || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-slate-600">
          {hint}
        </p>
      )}
      <input
        id={id}
        aria-required="true"
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={clsx(
          'mt-1 block min-h-11 w-full rounded-lg border px-3 py-2',
          error ? 'border-red-500' : 'border-slate-300',
        )}
        {...inputProps}
        {...registration}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-700">
          {error.message}
        </p>
      )}
    </div>
  );
}
