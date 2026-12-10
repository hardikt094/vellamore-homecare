import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { bearer, setupTestApp } from './helpers';

const ctx = setupTestApp();

describe('cross-household access', () => {
  it("a homeowner's list only contains their own household's requests", async () => {
    const alice = await ctx.tokenFor('alice');
    const bob = await ctx.tokenFor('bob');
    const alicesRequest = await ctx.createRequest(alice);

    const bobsList = await request(ctx.app).get('/api/requests').set(bearer(bob)).expect(200);
    const ids = bobsList.body.requests.map((r: { id: string }) => r.id);
    expect(ids).not.toContain(alicesRequest.id);
    for (const r of bobsList.body.requests) expect(r.householdName).toBe('48 Oak Avenue');
  });

  it("another household's request returns 404, the same as a missing one", async () => {
    const alice = await ctx.tokenFor('alice');
    const bob = await ctx.tokenFor('bob');
    const alicesRequest = await ctx.createRequest(alice);

    const other = await request(ctx.app)
      .get(`/api/requests/${alicesRequest.id}`)
      .set(bearer(bob))
      .expect(404);
    const missing = await request(ctx.app)
      .get('/api/requests/00000000-0000-0000-0000-000000000000')
      .set(bearer(bob))
      .expect(404);
    expect(other.body).toEqual(missing.body);
  });

  it('the status filter cannot be used to see other households', async () => {
    const bob = await ctx.tokenFor('bob');
    const res = await request(ctx.app)
      .get('/api/requests?status=IN_PROGRESS')
      .set(bearer(bob))
      .expect(200);
    // The only In progress request in the seed belongs to Alice.
    expect(res.body.requests).toEqual([]);
  });

  it('staff can see requests from every household', async () => {
    const staff = await ctx.tokenFor('staff');
    const res = await request(ctx.app).get('/api/requests').set(bearer(staff)).expect(200);
    const households = new Set(
      res.body.requests.map((r: { householdName: string }) => r.householdName),
    );
    expect(households).toEqual(new Set(['12 Maple Street', '48 Oak Avenue']));
  });
});

describe('staff-only status updates', () => {
  it('a homeowner cannot change the status of their own request', async () => {
    const alice = await ctx.tokenFor('alice');
    const created = await ctx.createRequest(alice);

    const res = await request(ctx.app)
      .patch(`/api/requests/${created.id}/status`)
      .set(bearer(alice))
      .send({ status: 'IN_PROGRESS' })
      .expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');

    const row = await ctx.prisma.request.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.status).toBe('NEW');
  });

  it('staff cannot create requests', async () => {
    const staff = await ctx.tokenFor('staff');
    await request(ctx.app)
      .post('/api/requests')
      .set(bearer(staff))
      .send({
        title: 'Staff request',
        description: 'Staff should not create these.',
        priority: 'LOW',
      })
      .expect(403);
  });
});

describe('authentication', () => {
  it('rejects requests without a token', async () => {
    const res = await request(ctx.app).get('/api/requests').expect(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
    await request(ctx.app)
      .patch('/api/requests/any/status')
      .send({ status: 'IN_PROGRESS' })
      .expect(401);
  });

  it('rejects a token signed with the wrong secret', async () => {
    const forged = jwt.sign({ role: 'STAFF' }, 'not-the-real-secret-not-the-real-secret', {
      subject: ctx.seed.users.staff.id,
    });
    await request(ctx.app).get('/api/requests').set(bearer(forged)).expect(401);
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({ role: 'STAFF' }, process.env.JWT_SECRET ?? '', {
      subject: ctx.seed.users.staff.id,
      expiresIn: -10,
    });
    await request(ctx.app).get('/api/requests').set(bearer(expired)).expect(401);
  });

  it('uses the role from the database, not the token', async () => {
    // A valid token for Alice that claims to be STAFF must still be treated as a homeowner.
    const tampered = jwt.sign({ role: 'STAFF' }, process.env.JWT_SECRET ?? '', {
      subject: ctx.seed.users.alice.id,
    });
    const created = await ctx.createRequest(await ctx.tokenFor('alice'));
    await request(ctx.app)
      .patch(`/api/requests/${created.id}/status`)
      .set(bearer(tampered))
      .send({ status: 'IN_PROGRESS' })
      .expect(403);
  });

  it('rejects a wrong password with a generic message', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong-password' })
      .expect(401);
    expect(res.body.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
    });
  });

  it('returns the current user without the password hash', async () => {
    const alice = await ctx.tokenFor('alice');
    const res = await request(ctx.app).get('/api/auth/me').set(bearer(alice)).expect(200);
    expect(res.body.user).toMatchObject({ email: 'alice@example.com', role: 'HOMEOWNER' });
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });
});
