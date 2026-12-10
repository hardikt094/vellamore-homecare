import { z } from 'zod';
import { PRIORITIES, ROLES, STATUSES } from './enums';

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 2000;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password').max(72, 'Password is too long'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt only uses the first 72 bytes

/** What the API accepts. Role and household are never taken from the client. */
export const registerSchema = z.object({
  name: z
    .string({ error: 'Full name is required' })
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name must be 80 characters or fewer'),
  email: z
    .string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Enter a valid email address')
    .max(254, 'Email is too long'),
  address: z
    .string({ error: 'Home address is required' })
    .trim()
    .min(3, 'Home address must be at least 3 characters')
    .max(120, 'Home address must be 120 characters or fewer'),
  password: z
    .string({ error: 'Password is required' })
    .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
    .max(PASSWORD_MAX, `Password must be ${PASSWORD_MAX} characters or fewer`),
});
export type RegisterInput = z.infer<typeof registerSchema>;

/** The form adds a confirmation field, checked in the browser only. */
export const registerFormSchema = registerSchema
  .extend({ confirmPassword: z.string().min(1, 'Confirm your password') })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
export type RegisterFormInput = z.infer<typeof registerFormSchema>;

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
