import request from 'supertest';
import { afterAll, beforeEach } from 'vitest';
import type { CreateRequestInput, RequestDetailDto } from '@vellamore/shared';
import { createApp } from '../src/app';
import { createPrismaClient } from '../src/db/client';
import { DEMO_PASSWORD, DEMO_USERS, resetDatabase, seedDatabase } from '../src/db/seed-data';

type DemoUser = keyof typeof DEMO_USERS;

/**
 * Creates an app wired to the test database and reseeds the data before every test,
 * so each test starts from the same known state.
 */
export function setupTestApp() {
  const prisma = createPrismaClient(process.env.DATABASE_URL ?? 'file:./test.db');
  const app = createApp({
    prisma,
    tokens: { secret: process.env.JWT_SECRET ?? '', expiresIn: '1h' },
    corsOrigin: 'http://localhost:5173',
    isTest: true,
  });

  const ctx = {
    app,
    prisma,
    seed: undefined as unknown as Awaited<ReturnType<typeof seedDatabase>>,

    async tokenFor(user: DemoUser): Promise<string> {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: DEMO_USERS[user].email, password: DEMO_PASSWORD })
        .expect(200);
      return res.body.token as string;
    },

    async createRequest(
      token: string,
      input: CreateRequestInput = {
        title: 'Garden gate is broken',
        description: 'The latch on the garden gate snapped and the gate will not close.',
        priority: 'MEDIUM',
      },
    ): Promise<RequestDetailDto> {
      const res = await request(app)
        .post('/api/requests')
        .set('Authorization', `Bearer ${token}`)
        .send(input)
        .expect(201);
      return res.body.request as RequestDetailDto;
    },
  };

  beforeEach(async () => {
    await resetDatabase(prisma);
    ctx.seed = await seedDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  return ctx;
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
