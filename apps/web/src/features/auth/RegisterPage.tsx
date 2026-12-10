import { useState, type InputHTMLAttributes } from 'react';
import { useForm, type FieldError, type UseFormRegisterReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useNavigate } from 'react-router';
import clsx from 'clsx';
import { Home } from 'lucide-react';
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  registerFormSchema,
  type RegisterFormInput,
  type RegisterInput,
  type RegisterResponse,
} from '@vellamore/shared';
import { api, ApiError } from '../../lib/api-client';
import { Button, Card } from '../../components/ui';
import { useAuthStore } from './auth-store';

export interface RegisteredState {
  registeredEmail: string;
}

function TextField({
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

const SERVER_FIELDS = ['name', 'email', 'address', 'password'] as const;

export function RegisterPage() {
  const token = useAuthStore((s) => s.token);
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput>({ resolver: zodResolver(registerFormSchema) });

  if (token) return <Navigate to="/requests" replace />;

  const onSubmit = handleSubmit(async ({ confirmPassword: _confirm, ...values }) => {
    setFormError(null);
    try {
      const body: RegisterInput = values;
      const result = await api<RegisterResponse>('/auth/register', { method: 'POST', body });
      const state: RegisteredState = { registeredEmail: result.user.email };
      navigate('/login', { replace: true, state });
    } catch (error) {
      if (error instanceof ApiError && error.details) {
        for (const field of SERVER_FIELDS) {
          const message = error.details[field]?.[0];
          if (message) setError(field, { message }, { shouldFocus: true });
        }
      }
      // A field-level message (such as "email already exists") is enough on its own.
      const fieldOnly = error instanceof ApiError && error.code === 'EMAIL_TAKEN';
      if (!fieldOnly) {
        setFormError(
          error instanceof ApiError ? error.message : 'Registration failed. Please try again.',
        );
      }
    }
  });

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="rounded-lg bg-brand-600 p-2 text-white">
            <Home className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
            <p className="text-sm text-slate-600">
              Request help with your home and follow progress.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {formError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {formError}
            </p>
          )}

          <TextField
            id="name"
            label="Full name"
            type="text"
            autoComplete="name"
            error={errors.name}
            registration={register('name')}
          />
          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email}
            registration={register('email')}
          />
          <TextField
            id="address"
            label="Home address"
            hint="For example “12 Maple Street”. Staff see this on your requests."
            type="text"
            autoComplete="street-address"
            error={errors.address}
            registration={register('address')}
          />
          <TextField
            id="password"
            label="Password"
            hint={`${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`}
            type="password"
            autoComplete="new-password"
            error={errors.password}
            registration={register('password')}
          />
          <TextField
            id="confirmPassword"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            error={errors.confirmPassword}
            registration={register('confirmPassword')}
          />

          <Button type="submit" loading={isSubmitting} className="w-full">
            Create account
          </Button>
        </form>

        <p className="mt-6 border-t border-slate-200 pt-4 text-center text-sm text-slate-700">
          Already have an account?{' '}
          <Link to="/login" className="rounded font-semibold text-brand-700 underline">
            Sign in
          </Link>
        </p>
      </Card>
    </main>
  );
}
