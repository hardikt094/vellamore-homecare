import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { DEMO_PASSWORD } from '../src/db/seed-data';
import { bearer, setupTestApp } from './helpers';

// Gaps found by the independent agent review (see AI_WORKLOG.md).
const ctx = setupTestApp();

describe('hardening', () => {
  it('returns 413, not 500, for a request body over the size limit', async () => {
    const alice = await ctx.tokenFor('alice');
    const res = await request(ctx.app)
      .post('/api/requests')
      .set(bearer(alice))
      .send({ title: 'Big', description: 'x'.repeat(30_000), priority: 'LOW' })
      .expect(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it.each([
    ['Bearer with no token', 'Bearer'],
    ['wrong scheme', 'Basic YWxpY2U6cGFzcw=='],
    ['garbage token', 'Bearer not-a-jwt'],
  ])('rejects a malformed Authorization header: %s', async (_label, header) => {
    await request(ctx.app).get('/api/requests').set('Authorization', header).expect(401);
  });

  it('returns no requests and refuses creation for a homeowner without a household', async () => {
    await ctx.prisma.user.update({
      where: { id: ctx.seed.users.alice.id },
      data: { householdId: null },
    });
    const alice = await ctx.tokenFor('alice');

    const list = await request(ctx.app).get('/api/requests').set(bearer(alice)).expect(200);
    expect(list.body.requests).toEqual([]);
    await request(ctx.app)
      .post('/api/requests')
      .set(bearer(alice))
      .send({ title: 'Orphan', description: 'No household attached.', priority: 'LOW' })
      .expect(403);
  });

  it('a role change in the database takes effect on the next request', async () => {
    const alice = await ctx.tokenFor('alice');
    const created = await ctx.createRequest(alice);
    // Token issued while the user was still staff.
    const formerStaff = await ctx.tokenFor('staff');
    await ctx.prisma.user.update({
      where: { id: ctx.seed.users.staff.id },
      data: { role: 'HOMEOWNER' },
    });
    // The same token no longer grants staff rights.
    await request(ctx.app)
      .patch(`/api/requests/${created.id}/status`)
      .set(bearer(formerStaff))
      .send({ status: 'IN_PROGRESS' })
      .expect(403);
  });

  it('limits repeated sign-in attempts with a 429', async () => {
    const limited = createApp({
      prisma: ctx.prisma,
      tokens: { secret: process.env.JWT_SECRET ?? '', expiresIn: '1h' },
      corsOrigin: 'http://localhost:5173',
      isTest: true,
      loginRateLimit: true,
    });
    for (let i = 0; i < 20; i++) {
      await request(limited)
        .post('/api/auth/login')
        .send({ email: 'alice@example.com', password: 'wrong' })
        .expect(401);
    }
    const res = await request(limited)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: DEMO_PASSWORD })
      .expect(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
