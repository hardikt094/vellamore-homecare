import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router';
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  registerFormSchema,
  type RegisterFormInput,
  type RegisterInput,
  type RegisterResponse,
} from '@vellamore/shared';
import { api, ApiError } from '../../lib/api-client';
import { Button } from '../../components/ui';
import { TextField } from '../../components/form/TextField';
import { AuthLayout } from '../../components/layout/AuthLayout';

export interface RegisteredState {
  registeredEmail: string;
}

const SERVER_FIELDS = ['name', 'email', 'address', 'password'] as const;

export function RegisterPage() {
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormInput>({ resolver: zodResolver(registerFormSchema) });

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
    <AuthLayout
      title="Create your account"
      subtitle="Request help with your home and follow progress."
    >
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
    </AuthLayout>
  );
}
