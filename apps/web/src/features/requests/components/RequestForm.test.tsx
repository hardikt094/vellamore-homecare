import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../lib/api-client';
import { RequestForm } from './RequestForm';

describe('RequestForm', () => {
  it('shows a clear message for each invalid field and does not submit', async () => {
    const onSubmit = vi.fn();
    render(<RequestForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(await screen.findByText('Title must be at least 3 characters')).toBeInTheDocument();
    expect(screen.getByText('Description must be at least 10 characters')).toBeInTheDocument();
    expect(screen.getByLabelText(/Title/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/Title/)).toHaveAccessibleDescription(
      expect.stringContaining('Title must be at least 3 characters'),
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('can be completed with the keyboard alone and submits trimmed values', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<RequestForm onSubmit={onSubmit} onCancel={() => {}} />);

    await user.tab();
    expect(screen.getByLabelText(/Title/)).toHaveFocus();
    await user.keyboard('  Leaking tap  ');
    await user.tab();
    expect(screen.getByLabelText(/Description/)).toHaveFocus();
    await user.keyboard('The kitchen tap drips all night.');
    await user.click(screen.getByRole('radio', { name: /Urgent/ }));
    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Leaking tap',
      description: 'The kitchen tap drips all night.',
      priority: 'URGENT',
    });
  });

  it('shows server validation errors next to the matching field', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Some fields are invalid.', {
        title: ['Title is already in use'],
      }),
    );
    const user = userEvent.setup();
    render(<RequestForm onSubmit={onSubmit} onCancel={() => {}} />);

    await user.type(screen.getByLabelText(/Title/), 'Leaking tap');
    await user.type(screen.getByLabelText(/Description/), 'The kitchen tap drips all night.');
    await user.click(screen.getByRole('button', { name: 'Submit request' }));

    expect(await screen.findByText('Title is already in use')).toBeInTheDocument();
    expect(screen.getByText('Some fields are invalid.')).toBeInTheDocument();
  });
});
