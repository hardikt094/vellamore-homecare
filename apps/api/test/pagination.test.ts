import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX, type RequestListResponse } from '@vellamore/shared';
import { bearer, setupTestApp } from './helpers';

const ctx = setupTestApp();

// The seed has 3 requests: 2 for Alice's household (1 NEW) and 1 for Bob's.
const EXTRA = 25;
const STAFF_TOTAL = 3 + EXTRA;
const ALICE_TOTAL = 2 + EXTRA;
const NEW_TOTAL = 1 + EXTRA;
// Derived from the shared default, so these tests follow it if it changes.
const STAFF_PAGES = Math.ceil(STAFF_TOTAL / PAGE_SIZE_DEFAULT);
const LAST_PAGE_SIZE = STAFF_TOTAL - (STAFF_PAGES - 1) * PAGE_SIZE_DEFAULT;

beforeEach(async () => {
  // All extra requests share one timestamp, so only the id tie-breaker keeps the order stable.
  const createdAt = new Date('2026-12-01T09:00:00.000Z');
  await ctx.prisma.request.createMany({
    data: Array.from({ length: EXTRA }, (_, i) => ({
      householdId: ctx.seed.households.maple.id,
      createdById: ctx.seed.users.alice.id,
      title: `Extra request ${i + 1}`,
      description: 'A synthetic request used to fill several pages.',
      priority: 'LOW' as const,
      createdAt,
    })),
  });
});

async function list(token: string, query = '') {
  const res = await request(ctx.app).get(`/api/requests${query}`).set(bearer(token)).expect(200);
  return res.body as RequestListResponse;
}

describe('request list pagination', () => {
  it('returns the first page with the default page size and the totals', async () => {
    const body = await list(await ctx.tokenFor('staff'));

    expect(body.requests).toHaveLength(PAGE_SIZE_DEFAULT);
    expect(body).toMatchObject({
      page: 1,
      pageSize: PAGE_SIZE_DEFAULT,
      total: STAFF_TOTAL,
      totalPages: STAFF_PAGES,
    });
  });

  it('returns the rest on the last page', async () => {
    const body = await list(await ctx.tokenFor('staff'), `?page=${STAFF_PAGES}`);

    expect(body.requests).toHaveLength(LAST_PAGE_SIZE);
    expect(body.page).toBe(STAFF_PAGES);
  });

  it('walks every request exactly once, newest first, even with equal timestamps', async () => {
    const staff = await ctx.tokenFor('staff');
    const first = await list(staff, '?pageSize=7');
    const seen: RequestListResponse['requests'] = [...first.requests];
    for (let page = 2; page <= first.totalPages; page++) {
      seen.push(...(await list(staff, `?pageSize=7&page=${page}`)).requests);
    }

    expect(first.totalPages).toBe(Math.ceil(STAFF_TOTAL / 7));
    expect(new Set(seen.map((r) => r.id)).size).toBe(STAFF_TOTAL);
    const times = seen.map((r) => Date.parse(r.createdAt));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it('pages within a status filter', async () => {
    const body = await list(await ctx.tokenFor('staff'), '?status=NEW&pageSize=10&page=3');

    expect(body).toMatchObject({ page: 3, pageSize: 10, total: NEW_TOTAL, totalPages: 3 });
    expect(body.requests).toHaveLength(NEW_TOTAL - 20);
    expect(body.requests.every((r) => r.status === 'NEW')).toBe(true);
  });

  it("counts only the homeowner's own household in the total", async () => {
    const bob = await list(await ctx.tokenFor('bob'));
    expect(bob).toMatchObject({ total: 1, totalPages: 1 });
    expect(bob.requests.map((r) => r.householdName)).toEqual(['48 Oak Avenue']);

    const alice = await list(await ctx.tokenFor('alice'), `?pageSize=${PAGE_SIZE_MAX}`);
    expect(alice.total).toBe(ALICE_TOTAL);
    expect(alice.requests.every((r) => r.householdName === '12 Maple Street')).toBe(true);
  });

  it('returns an empty page with the real totals for a page past the end', async () => {
    const body = await list(await ctx.tokenFor('staff'), '?page=99');

    expect(body.requests).toEqual([]);
    expect(body).toMatchObject({ page: 99, total: STAFF_TOTAL, totalPages: STAFF_PAGES });
  });

  it.each([
    ['page=0', 'page'],
    ['page=-1', 'page'],
    ['page=1.5', 'page'],
    ['page=abc', 'page'],
    ['pageSize=0', 'pageSize'],
    [`pageSize=${PAGE_SIZE_MAX + 1}`, 'pageSize'],
  ])('rejects %s with a 400 that names the field', async (query, field) => {
    const staff = await ctx.tokenFor('staff');
    const res = await request(ctx.app).get(`/api/requests?${query}`).set(bearer(staff)).expect(400);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toHaveProperty(field);
  });
});
