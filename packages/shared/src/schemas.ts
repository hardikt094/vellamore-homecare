import { z } from 'zod';
import { PRIORITIES, ROLES, STATUSES } from './enums';

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 2000;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password').max(72, 'Password is too long'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const createRequestSchema = z.object({
  title: z
    .string({ error: 'Title is required' })
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(TITLE_MAX, `Title must be ${TITLE_MAX} characters or fewer`),
  description: z
    .string({ error: 'Description is required' })
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(DESCRIPTION_MAX, `Description must be ${DESCRIPTION_MAX} characters or fewer`),
  priority: z.enum(PRIORITIES, { error: 'Choose a priority' }),
});
export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export const updateStatusSchema = z.object({
  status: z.enum(STATUSES, { error: 'Status must be NEW, IN_PROGRESS, or COMPLETE' }),
});
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;

export const listRequestsQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
});
export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;

export const roleSchema = z.enum(ROLES);
