import bcrypt from 'bcryptjs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { bearer, setupTestApp } from './helpers';

const ctx = setupTestApp();

const newUser = {
  name: 'Dana Lee',
  email: 'dana@example.com',
  address: '7 Birch Lane',
  password: 'correct-horse-battery',
};

async function register(body: Record<string, unknown> = newUser) {
  return request(ctx.app).post('/api/auth/register').send(body);
}

async function signIn(email: string, password: string) {
  const res = await request(ctx.app).post('/api/auth/login').send({ email, password }).expect(200);
  return res.body.token as string;
}

describe('self-registration', () => {
  it('creates a homeowner with a new household and does not sign them in', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email: 'dana@example.com',
      name: 'Dana Lee',
      role: 'HOMEOWNER',
    });
    // Registration does not return a session: the user signs in afterwards.
    expect(res.body.token).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');

    const household = await ctx.prisma.household.findUniqueOrThrow({
      where: { id: res.body.user.householdId },
    });
    expect(household.name).toBe('7 Birch Lane');
    expect([ctx.seed.households.maple.id, ctx.seed.households.oak.id]).not.toContain(household.id);
  });

  it('lets the new user sign in and use the app, isolated from other households', async () => {
    await register();
    const dana = await signIn('dana@example.com', newUser.password);

    // Sees nothing from the seeded households.
    const empty = await request(ctx.app).get('/api/requests').set(bearer(dana)).expect(200);
    expect(empty.body.requests).toEqual([]);

    // Can create a request, which others cannot see but staff can.
    const created = await ctx.createRequest(dana);
    expect(created.householdName).toBe('7 Birch Lane');
    const alice = await ctx.tokenFor('alice');
    await request(ctx.app).get(`/api/requests/${created.id}`).set(bearer(alice)).expect(404);
    const staff = await ctx.tokenFor('staff');
    await request(ctx.app).get(`/api/requests/${created.id}`).set(bearer(staff)).expect(200);
  });

  it('ignores a role or household sent by the client', async () => {
    const res = await register({
      ...newUser,
      role: 'STAFF',
      householdId: ctx.seed.households.maple.id,
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('HOMEOWNER');
    expect(res.body.user.householdId).not.toBe(ctx.seed.households.maple.id);
  });

  it("typing an existing household's address creates a separate household", async () => {
    const res = await register({ ...newUser, address: '12 Maple Street' });
    expect(res.status).toBe(201);
    expect(res.body.user.householdId).not.toBe(ctx.seed.households.maple.id);

    const dana = await signIn('dana@example.com', newUser.password);
    const list = await request(ctx.app).get('/api/requests').set(bearer(dana)).expect(200);
    expect(list.body.requests).toEqual([]);
  });

  it('rejects a duplicate email, ignoring case and spaces, with a clear message', async () => {
    const res = await register({ ...newUser, email: '  ALICE@Example.com ' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({
      code: 'EMAIL_TAKEN',
      message: 'An account with this email already exists.',
      details: { email: ['An account with this email already exists.'] },
    });
  });

  it('allows only one of two simultaneous signups with the same email', async () => {
    const results = await Promise.all([register(), register()]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await ctx.prisma.user.count({ where: { email: 'dana@example.com' } })).toBe(1);
  });

  it.each([
    ['missing name', { name: '' }, 'name'],
    ['invalid email', { email: 'not-an-email' }, 'email'],
    ['missing address', { address: ' ' }, 'address'],
    ['short password', { password: 'short' }, 'password'],
  ])('rejects %s and saves nothing', async (_label, override, field) => {
    const usersBefore = await ctx.prisma.user.count();
    const householdsBefore = await ctx.prisma.household.count();

    const res = await register({ ...newUser, ...override });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toHaveProperty(field);

    expect(await ctx.prisma.user.count()).toBe(usersBefore);
    expect(await ctx.prisma.household.count()).toBe(householdsBefore);
  });

  it('stores a hashed password, never the plain text', async () => {
    await register();
    const user = await ctx.prisma.user.findUniqueOrThrow({ where: { email: 'dana@example.com' } });
    expect(user.passwordHash).not.toContain(newUser.password);
    expect(user.passwordHash).toMatch(/^\$2[aby]\$10\$/);
  });
});

describe('long passwords', () => {
  // bcrypt alone ignores everything after byte 72, so these two would be the same password.
  const sharedStart = 'p'.repeat(80);
  const longPassword = `${sharedStart}-first-ending`;
  const sameStartPassword = `${sharedStart}-other-ending`;

  const login = (email: string, password: string) =>
    request(ctx.app).post('/api/auth/login').send({ email, password });

  it('accepts a password longer than 72 characters and uses all of it', async () => {
    expect((await register({ ...newUser, password: longPassword })).status).toBe(201);

    await signIn(newUser.email, longPassword);
    expect((await login(newUser.email, sameStartPassword)).status).toBe(401);
  });

  it('counts every character, including accented letters and emoji', async () => {
    const password = 'é🔑'.repeat(40);
    expect((await register({ ...newUser, password })).status).toBe(201);

    await signIn(newUser.email, password);
    expect((await login(newUser.email, `${password.slice(0, -2)}xx`)).status).toBe(401);
  });

  it('still signs in accounts whose hash was made before pre-hashing', async () => {
    await ctx.prisma.user.update({
      where: { email: 'alice@example.com' },
      data: { passwordHash: await bcrypt.hash('an-older-password', 10) },
    });

    await signIn('alice@example.com', 'an-older-password');
    expect((await login('alice@example.com', 'a-wrong-password')).status).toBe(401);
  });
});
