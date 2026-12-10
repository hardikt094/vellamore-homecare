import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { mockApi } from '../../test/utils';
import { useAuthStore } from './auth-store';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

function renderRegister() {
  useAuthStore.setState({ token: null, user: null });
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillForm(overrides: Partial<Record<string, string>> = {}) {
  const values = {
    name: 'Dana Lee',
    email: 'dana@example.com',
    address: '7 Birch Lane',
    password: 'correct-horse-battery',
    confirm: 'correct-horse-battery',
    ...overrides,
  };
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Full name'), values.name);
  await user.type(screen.getByLabelText('Email'), values.email);
  await user.type(screen.getByLabelText('Home address'), values.address);
  await user.type(screen.getByLabelText('Password'), values.password);
  await user.type(screen.getByLabelText('Confirm password'), values.confirm);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

describe('RegisterPage', () => {
  it('validates every field before calling the API', async () => {
    const fetchMock = mockApi({});
    renderRegister();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Full name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Home address must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('catches mismatched passwords', async () => {
    const fetchMock = mockApi({});
    renderRegister();
    await fillForm({ confirm: 'something-else' });

    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows "already exists" on the email field', async () => {
    mockApi({
      'POST /api/auth/register': {
        status: 409,
        body: {
          error: {
            code: 'EMAIL_TAKEN',
            message: 'An account with this email already exists.',
            details: { email: ['An account with this email already exists.'] },
          },
        },
      },
    });
    renderRegister();
    await fillForm({ email: 'alice@example.com' });

    const email = screen.getByLabelText('Email');
    expect(
      await screen.findByText('An account with this email already exists.'),
    ).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveFocus();
  });

  it('sends only the API fields, then opens sign-in with the email filled in', async () => {
    const fetchMock = mockApi({
      'POST /api/auth/register': {
        status: 201,
        body: {
          user: {
            id: 'u-dana',
            email: 'dana@example.com',
            name: 'Dana Lee',
            role: 'HOMEOWNER',
            householdId: 'h-birch',
          },
        },
      },
    });
    renderRegister();
    await fillForm();

    expect(await screen.findByRole('status')).toHaveTextContent('Your account has been created');
    expect(screen.getByLabelText('Email')).toHaveValue('dana@example.com');
    expect(screen.getByLabelText('Password')).toHaveFocus();
    // Not signed in automatically.
    expect(useAuthStore.getState().token).toBeNull();

    const sent = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(sent).toEqual({
      name: 'Dana Lee',
      email: 'dana@example.com',
      address: '7 Birch Lane',
      password: 'correct-horse-battery',
    });
  });
});
