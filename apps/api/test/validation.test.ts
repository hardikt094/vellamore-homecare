import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { DESCRIPTION_MAX, TITLE_MAX } from '@vellamore/shared';
import { bearer, setupTestApp } from './helpers';

const ctx = setupTestApp();

describe('server-side input validation', () => {
  it('rejects a request with missing fields and explains each one', async () => {
    const alice = await ctx.tokenFor('alice');
    const res = await request(ctx.app)
      .post('/api/requests')
      .set(bearer(alice))
      .send({})
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.details)).toEqual(
      expect.arrayContaining(['title', 'description', 'priority']),
    );
  });

  it.each([
    ['title too short', { title: 'ab' }, 'title'],
    ['title only spaces', { title: '      ' }, 'title'],
    ['title too long', { title: 'x'.repeat(TITLE_MAX + 1) }, 'title'],
    ['description too long', { description: 'x'.repeat(DESCRIPTION_MAX + 1) }, 'description'],
    ['unknown priority', { priority: 'CRITICAL' }, 'priority'],
    ['wrong type', { title: 12345 }, 'title'],
  ])('rejects %s', async (_label, override, field) => {
    const alice = await ctx.tokenFor('alice');
    const res = await request(ctx.app)
      .post('/api/requests')
      .set(bearer(alice))
      .send({
        title: 'Valid title',
        description: 'A valid description of the problem.',
        priority: 'LOW',
        ...override,
      })
      .expect(400);
    expect(res.body.error.details).toHaveProperty(field);
  });

  it('does not save anything when validation fails', async () => {
    const alice = await ctx.tokenFor('alice');
    const before = await ctx.prisma.request.count();
    await request(ctx.app)
      .post('/api/requests')
      .set(bearer(alice))
      .send({ title: 'x' })
      .expect(400);
    expect(await ctx.prisma.request.count()).toBe(before);
  });

  it('rejects malformed JSON', async () => {
    const alice = await ctx.tokenFor('alice');
    const res = await request(ctx.app)
      .post('/api/requests')
      .set(bearer(alice))
      .set('Content-Type', 'application/json')
      .send('{"title": ')
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an unknown status filter', async () => {
    const staff = await ctx.tokenFor('staff');
    await request(ctx.app).get('/api/requests?status=DONE').set(bearer(staff)).expect(400);
  });

  it('rejects an unknown status value on update', async () => {
    const staff = await ctx.tokenFor('staff');
    const alice = await ctx.tokenFor('alice');
    const created = await ctx.createRequest(alice);
    const res = await request(ctx.app)
      .patch(`/api/requests/${created.id}/status`)
      .set(bearer(staff))
      .send({ status: 'DONE' })
      .expect(400);
    expect(res.body.error.details).toHaveProperty('status');
  });
});
