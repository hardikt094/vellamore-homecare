import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Status } from '@vellamore/shared';
import { bearer, setupTestApp } from './helpers';

const ctx = setupTestApp();

async function requestIn(status: Status) {
  const alice = await ctx.tokenFor('alice');
  const staff = await ctx.tokenFor('staff');
  const created = await ctx.createRequest(alice);
  const path = ['NEW', 'IN_PROGRESS', 'COMPLETE'] as const;
  for (const next of path.slice(1, path.indexOf(status) + 1)) {
    await request(ctx.app)
      .patch(`/api/requests/${created.id}/status`)
      .set(bearer(staff))
      .send({ status: next })
      .expect(200);
  }
  return { id: created.id, staff };
}

describe('status transitions', () => {
  it.each<[Status, Status]>([
    ['NEW', 'COMPLETE'],
    ['NEW', 'NEW'],
    ['IN_PROGRESS', 'NEW'],
    ['IN_PROGRESS', 'IN_PROGRESS'],
    ['COMPLETE', 'NEW'],
    ['COMPLETE', 'IN_PROGRESS'],
    ['COMPLETE', 'COMPLETE'],
  ])('rejects %s -> %s with 409 and leaves the request unchanged', async (from, to) => {
    const { id, staff } = await requestIn(from);
    const eventsBefore = await ctx.prisma.statusEvent.count({ where: { requestId: id } });

    const res = await request(ctx.app)
      .patch(`/api/requests/${id}/status`)
      .set(bearer(staff))
      .send({ status: to })
      .expect(409);
    expect(res.body.error.code).toBe('INVALID_TRANSITION');

    const row = await ctx.prisma.request.findUniqueOrThrow({ where: { id } });
    expect(row.status).toBe(from);
    expect(await ctx.prisma.statusEvent.count({ where: { requestId: id } })).toBe(eventsBefore);
  });

  it('allows only one of two simultaneous identical updates', async () => {
    const { id, staff } = await requestIn('NEW');
    const send = () =>
      request(ctx.app)
        .patch(`/api/requests/${id}/status`)
        .set(bearer(staff))
        .send({ status: 'IN_PROGRESS' });

    const results = await Promise.all([send(), send()]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await ctx.prisma.statusEvent.count({ where: { requestId: id } })).toBe(2);
  });

  it('returns 404 when updating a request that does not exist', async () => {
    const staff = await ctx.tokenFor('staff');
    await request(ctx.app)
      .patch('/api/requests/does-not-exist/status')
      .set(bearer(staff))
      .send({ status: 'IN_PROGRESS' })
      .expect(404);
  });
});
