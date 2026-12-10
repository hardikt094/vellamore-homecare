import { describe, expect, it } from 'vitest';
import {
  listRequestsQuerySchema,
  loginSchema,
  PAGE_SIZE_DEFAULT,
  PAGE_SIZE_MAX,
  PASSWORD_MIN,
  registerSchema,
} from './schemas';

const validRegistration = {
  name: 'Dana Reed',
  email: 'dana@example.com',
  address: '7 Elm Road',
  password: 'a-strong-password',
};

const messagesFor = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe('registerSchema', () => {
  it('accepts passwords of any length above the minimum, including multibyte ones', () => {
    for (const password of ['x'.repeat(73), 'x'.repeat(500), 'é🔑'.repeat(100)]) {
      expect(registerSchema.safeParse({ ...validRegistration, password }).success).toBe(true);
    }
  });

  it('rejects a password shorter than the minimum', () => {
    const password = 'x'.repeat(PASSWORD_MIN - 1);
    expect(messagesFor(registerSchema.safeParse({ ...validRegistration, password }))).toEqual([
      `Password must be at least ${PASSWORD_MIN} characters`,
    ]);
  });
});

describe('loginSchema', () => {
  it('normalizes the email', () => {
    const result = loginSchema.parse({ email: '  Alice@Example.COM ', password: 'secret' });
    expect(result.email).toBe('alice@example.com');
  });

  it('explains missing fields in plain words', () => {
    expect(messagesFor(loginSchema.safeParse({}))).toEqual([
      'Email is required',
      'Password is required',
    ]);
  });

  it('rejects an overlong email, as registration does', () => {
    const email = `${'a'.repeat(250)}@example.com`;
    expect(loginSchema.safeParse({ email, password: 'secret' }).success).toBe(false);
  });
});

describe('listRequestsQuerySchema', () => {
  it('defaults to the first page of the default size', () => {
    expect(listRequestsQuerySchema.parse({})).toEqual({ page: 1, pageSize: PAGE_SIZE_DEFAULT });
  });

  it('reads page numbers from query string text', () => {
    expect(listRequestsQuerySchema.parse({ page: '3', pageSize: '10' })).toMatchObject({
      page: 3,
      pageSize: 10,
    });
  });

  it('explains an invalid page and page size', () => {
    expect(messagesFor(listRequestsQuerySchema.safeParse({ page: '0' }))).toEqual([
      'Page must be a whole number of 1 or more',
    ]);
    expect(
      messagesFor(listRequestsQuerySchema.safeParse({ pageSize: String(PAGE_SIZE_MAX + 1) })),
    ).toEqual([`Page size must be a whole number from 1 to ${PAGE_SIZE_MAX}`]);
  });

  it('explains an unknown status filter', () => {
    expect(messagesFor(listRequestsQuerySchema.safeParse({ status: 'DONE' }))).toEqual([
      'Status filter must be NEW, IN_PROGRESS, or COMPLETE',
    ]);
  });
});
