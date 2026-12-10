import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import clsx from 'clsx';
import {
  createRequestSchema,
  DESCRIPTION_MAX,
  PRIORITIES,
  PRIORITY_LABELS,
  TITLE_MAX,
  type CreateRequestInput,
} from '@vellamore/shared';
import { ApiError } from '../../../lib/api-client';
import { Button } from '../../../components/ui';

const PRIORITY_HINTS = {
  LOW: 'Whenever convenient',
  MEDIUM: 'Within a week or so',
  HIGH: 'In the next few days',
  URGENT: 'Safety risk or causing damage',
} as const;

const inputClass = (invalid: boolean) =>
  clsx(
    'mt-1 block w-full rounded-lg border px-3 py-2',
    invalid ? 'border-red-500' : 'border-slate-300',
  );

export function RequestForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (values: CreateRequestInput) => Promise<unknown>;
  onCancel: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateRequestInput>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: { title: '', description: '', priority: 'MEDIUM' },
  });

  const [title, description] = useWatch({ control, name: ['title', 'description'] });
  const titleLength = title?.length ?? 0;
  const descriptionLength = description?.length ?? 0;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      // Show server-side validation messages next to the matching fields.
      if (error instanceof ApiError && error.details) {
        for (const [field, messages] of Object.entries(error.details)) {
          if (field in values) {
            setError(field as keyof CreateRequestInput, { message: messages[0] });
          }
        }
      }
      setFormError(error instanceof Error ? error.message : 'Could not submit. Please try again.');
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {formError}
        </p>
      )}

      <div>
        <label htmlFor="title" className="block text-sm font-medium text-slate-800">
          Title{' '}
          <span className="text-red-700" aria-hidden="true">
            *
          </span>
        </label>
        <p id="title-hint" className="text-sm text-slate-600">
          A short summary, for example “Kitchen tap is leaking”.
        </p>
        <input
          id="title"
          type="text"
          aria-required="true"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={clsx('title-hint title-count', errors.title && 'title-error')}
          className={inputClass(!!errors.title)}
          {...register('title')}
        />
        <div className="mt-1 flex justify-between gap-2 text-sm">
          {errors.title ? (
            <p id="title-error" role="alert" className="text-red-700">
              {errors.title.message}
            </p>
          ) : (
            <span />
          )}
          <span id="title-count" className="shrink-0 text-slate-500">
            {titleLength}/{TITLE_MAX}
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-slate-800">
          Description{' '}
          <span className="text-red-700" aria-hidden="true">
            *
          </span>
        </label>
        <p id="description-hint" className="text-sm text-slate-600">
          What is happening, where in the home, and since when.
        </p>
        <textarea
          id="description"
          rows={5}
          aria-required="true"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={clsx(
            'description-hint description-count',
            errors.description && 'description-error',
          )}
          className={inputClass(!!errors.description)}
          {...register('description')}
        />
        <div className="mt-1 flex justify-between gap-2 text-sm">
          {errors.description ? (
            <p id="description-error" role="alert" className="text-red-700">
              {errors.description.message}
            </p>
          ) : (
            <span />
          )}
          <span id="description-count" className="shrink-0 text-slate-500">
            {descriptionLength}/{DESCRIPTION_MAX}
          </span>
        </div>
      </div>

      <fieldset aria-describedby={errors.priority ? 'priority-error' : undefined}>
        <legend className="text-sm font-medium text-slate-800">
          Priority{' '}
          <span className="text-red-700" aria-hidden="true">
            *
          </span>
        </legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PRIORITIES.map((priority) => (
            <label
              key={priority}
              className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-slate-300 p-3 has-checked:border-brand-600 has-checked:bg-brand-50"
            >
              <input
                type="radio"
                value={priority}
                className="mt-1 accent-brand-600"
                {...register('priority')}
              />
              <span>
                <span className="block font-medium text-slate-900">
                  {PRIORITY_LABELS[priority]}
                </span>
                <span className="block text-sm text-slate-600">{PRIORITY_HINTS[priority]}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.priority && (
          <p id="priority-error" role="alert" className="mt-1 text-sm text-red-700">
            {errors.priority.message}
          </p>
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Submit request
        </Button>
      </div>
    </form>
  );
}
