import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasDemoData, resetDatabase, seedDatabase } from '../src/db/seed-data';
import { setupTestApp } from './helpers';

const ctx = setupTestApp();

async function registerNewUser() {
  await request(ctx.app)
    .post('/api/auth/register')
    .send({
      name: 'Dana Reed',
      email: 'dana@example.com',
      address: '7 Elm Road',
      password: 'a-strong-password',
    })
    .expect(201);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('demo seed safety', () => {
  it('reports existing demo data so the seed script skips it', async () => {
    expect(await hasDemoData(ctx.prisma)).toBe(true);
    await resetDatabase(ctx.prisma);
    expect(await hasDemoData(ctx.prisma)).toBe(false);
  });

  it('never deletes data: seeding again fails as a whole and keeps every row', async () => {
    await registerNewUser();
    const users = await ctx.prisma.user.count();
    const households = await ctx.prisma.household.count();
    const requests = await ctx.prisma.request.count();

    await expect(seedDatabase(ctx.prisma)).rejects.toThrow();

    expect(await ctx.prisma.user.count()).toBe(users);
    expect(await ctx.prisma.household.count()).toBe(households);
    expect(await ctx.prisma.request.count()).toBe(requests);
    expect(await ctx.prisma.user.findUnique({ where: { email: 'dana@example.com' } })).not.toBe(
      null,
    );
  });

  it.each(['development', 'production'])(
    'refuses to reset the database when NODE_ENV is %s',
    async (nodeEnv) => {
      await registerNewUser();
      const users = await ctx.prisma.user.count();
      vi.stubEnv('NODE_ENV', nodeEnv);

      await expect(resetDatabase(ctx.prisma)).rejects.toThrow(/only runs when NODE_ENV is "test"/);
      expect(await ctx.prisma.user.count()).toBe(users);
    },
  );
});
