import { z } from 'zod';
import { AppError } from './errors';

/** Parses input with a shared Zod schema, or throws a 400 with per-field messages. */
export function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const { fieldErrors, formErrors } = z.flattenError(result.error);
    const details: Record<string, string[]> = {};
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (Array.isArray(messages) && messages.length > 0) details[field] = messages;
    }
    if (formErrors.length > 0) details._ = formErrors;
    throw new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid.', details);
  }
  return result.data;
}
