import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { RequestDetailDto } from '@vellamore/shared';
import { bearer, setupTestApp } from './helpers';

const ctx = setupTestApp();

describe('complete homeowner-to-staff workflow', () => {
  it('homeowner creates a request, staff moves it to Complete, history records every step', async () => {
    const alice = await ctx.tokenFor('alice');
    const staff = await ctx.tokenFor('staff');

    // 1. Homeowner submits a request. It starts as New with one history event.
    const created = await ctx.createRequest(alice, {
      title: '  Boiler makes a banging noise  ',
      description: 'The boiler bangs loudly every time the heating turns on in the morning.',
      priority: 'URGENT',
    });
    expect(created).toMatchObject({
      title: 'Boiler makes a banging noise',
      priority: 'URGENT',
      status: 'NEW',
      householdName: '12 Maple Street',
      createdBy: { name: 'Alice Morgan', role: 'HOMEOWNER' },
    });
    expect(created.history).toHaveLength(1);

    // 2. It appears in the homeowner's own list.
    const own = await request(ctx.app).get('/api/requests').set(bearer(alice)).expect(200);
    expect(own.body.requests.map((r: { id: string }) => r.id)).toContain(created.id);

    // 3. Staff can see it in the New filter.
    const staffNew = await request(ctx.app)
      .get('/api/requests?status=NEW')
      .set(bearer(staff))
      .expect(200);
    expect(staffNew.body.requests.map((r: { id: string }) => r.id)).toContain(created.id);

    // 4. Staff advance it New -> In progress -> Complete.
    await request(ctx.app)
      .patch(`/api/requests/${created.id}/status`)
      .set(bearer(staff))
      .send({ status: 'IN_PROGRESS' })
      .expect(200);
    const completed = await request(ctx.app)
      .patch(`/api/requests/${created.id}/status`)
      .set(bearer(staff))
      .send({ status: 'COMPLETE' })
      .expect(200);
    expect(completed.body.request.status).toBe('COMPLETE');

    // 5. The homeowner sees the final status and the full audit trail.
    const detail = await request(ctx.app)
      .get(`/api/requests/${created.id}`)
      .set(bearer(alice))
      .expect(200);
    const body = detail.body.request as RequestDetailDto;
    expect(body.status).toBe('COMPLETE');
    expect(body.history.map((e) => [e.fromStatus, e.toStatus, e.actor.name])).toEqual([
      [null, 'NEW', 'Alice Morgan'],
      ['NEW', 'IN_PROGRESS', 'Sam Patel'],
      ['IN_PROGRESS', 'COMPLETE', 'Sam Patel'],
    ]);
    for (const event of body.history) {
      expect(Number.isNaN(Date.parse(event.createdAt))).toBe(false);
    }
  });

  it('persists requests in the database, not in memory', async () => {
    const alice = await ctx.tokenFor('alice');
    const created = await ctx.createRequest(alice);
    const row = await ctx.prisma.request.findUnique({ where: { id: created.id } });
    expect(row?.title).toBe(created.title);
  });
});
