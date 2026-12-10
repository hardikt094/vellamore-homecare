import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { CheckCircle2, Home } from 'lucide-react';
import { loginSchema, type LoginInput, type LoginResponse } from '@vellamore/shared';
import { api, ApiError } from '../../lib/api-client';
import { Button, Card } from '../../components/ui';
import { useAuthStore } from './auth-store';

// Synthetic demo accounts, shown on screen to make review easy.
const DEMO_ACCOUNTS = [
  { label: 'Alice (homeowner)', email: 'alice@example.com' },
  { label: 'Bob (homeowner)', email: 'bob@example.com' },
  { label: 'Sam (staff)', email: 'staff@example.com' },
];
const DEMO_PASSWORD = 'Password123!';

export function LoginPage() {
  const { token, signIn } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);
  const state = location.state as { from?: string; registeredEmail?: string } | null;
  const registeredEmail = state?.registeredEmail;
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: registeredEmail ?? '', password: '' },
  });

  // Just registered: the email is filled in, so put the cursor in the password field.
  useEffect(() => {
    if (registeredEmail) setFocus('password');
  }, [registeredEmail, setFocus]);

  if (token) return <Navigate to="/requests" replace />;

  const from = state?.from ?? '/requests';

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await api<LoginResponse>('/auth/login', { method: 'POST', body: values });
      signIn(result.token, result.user);
      navigate(from, { replace: true });
    } catch (error) {
      setFormError(error instanceof ApiError ? error.message : 'Sign-in failed. Please try again.');
    }
  });

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD, { shouldValidate: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="rounded-lg bg-brand-600 p-2 text-white">
            <Home className="size-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Vellamore Home Requests</h1>
            <p className="text-sm text-slate-600">Sign in to request help or manage requests.</p>
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-4">
          {registeredEmail && (
            <p
              role="status"
              className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Your account has been created. Sign in with your new password to continue.
            </p>
          )}
          {formError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
              {formError}
            </p>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-800">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2"
              {...register('email')}
            />
            {errors.email && (
              <p id="email-error" role="alert" className="mt-1 text-sm text-red-700">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-800">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2"
              {...register('password')}
            />
            {errors.password && (
              <p id="password-error" role="alert" className="mt-1 text-sm text-red-700">
                {errors.password.message}
              </p>
            )}
          </div>

          <Button type="submit" loading={isSubmitting} className="w-full">
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-700">
          New to Vellamore?{' '}
          <Link to="/register" className="rounded font-semibold text-brand-700 underline">
            Create an account
          </Link>
        </p>

        <section aria-labelledby="demo-heading" className="mt-6 border-t border-slate-200 pt-4">
          <h2 id="demo-heading" className="text-sm font-semibold text-slate-800">
            Demo accounts
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Password for all: <code className="font-mono">{DEMO_PASSWORD}</code>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.email}
                variant="secondary"
                onClick={() => fillDemo(account.email)}
              >
                Use {account.label}
              </Button>
            ))}
          </div>
        </section>
      </Card>
    </main>
  );
}
