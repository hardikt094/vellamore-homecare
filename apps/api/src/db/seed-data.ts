import { hashPassword } from '../lib/passwords';
import type { PrismaClient } from './client';

/** Synthetic demo data only. All accounts share one demo password. */
export const DEMO_PASSWORD = 'Password123!';

export const DEMO_USERS = {
  alice: { email: 'alice@example.com', name: 'Alice Morgan' },
  bob: { email: 'bob@example.com', name: 'Bob Chen' },
  staff: { email: 'staff@example.com', name: 'Sam Patel' },
} as const;

/** True when any demo account already exists, so seeding again would clash or duplicate. */
export async function hasDemoData(prisma: PrismaClient): Promise<boolean> {
  const emails = Object.values(DEMO_USERS).map((user) => user.email);
  return (await prisma.user.count({ where: { email: { in: emails } } })) > 0;
}

/**
 * Deletes every row in every table. Destructive, so it refuses to run outside the test
 * environment: it must never be able to wipe a development or production database.
 */
export async function resetDatabase(prisma: PrismaClient) {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('resetDatabase deletes all data and only runs when NODE_ENV is "test".');
  }
  await prisma.$transaction([
    prisma.statusEvent.deleteMany(),
    prisma.request.deleteMany(),
    prisma.user.deleteMany(),
    prisma.household.deleteMany(),
  ]);
}

/**
 * Inserts the demo households, users, and requests. Never deletes anything. Runs in one
 * transaction, so a failure (for example, a demo email that is already taken) leaves the
 * database unchanged. Check `hasDemoData` first, or call `resetDatabase` in tests.
 */
export async function seedDatabase(prisma: PrismaClient) {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  return prisma.$transaction(async (tx) => {
    const maple = await tx.household.create({ data: { name: '12 Maple Street' } });
    const oak = await tx.household.create({ data: { name: '48 Oak Avenue' } });

    const alice = await tx.user.create({
      data: { ...DEMO_USERS.alice, passwordHash, role: 'HOMEOWNER', householdId: maple.id },
    });
    const bob = await tx.user.create({
      data: { ...DEMO_USERS.bob, passwordHash, role: 'HOMEOWNER', householdId: oak.id },
    });
    const staff = await tx.user.create({
      data: { ...DEMO_USERS.staff, passwordHash, role: 'STAFF' },
    });

    // Alice: one new request and one in progress.
    await tx.request.create({
      data: {
        householdId: maple.id,
        createdById: alice.id,
        title: 'Kitchen tap is leaking',
        description: 'The cold tap in the kitchen drips constantly, even when fully closed.',
        priority: 'HIGH',
        history: { create: [{ fromStatus: null, toStatus: 'NEW', actorId: alice.id }] },
      },
    });
    await tx.request.create({
      data: {
        householdId: maple.id,
        createdById: alice.id,
        title: 'Back door lock is stiff',
        description: 'The key is hard to turn in the back door lock, especially in the morning.',
        priority: 'MEDIUM',
        status: 'IN_PROGRESS',
        history: {
          create: [
            { fromStatus: null, toStatus: 'NEW', actorId: alice.id },
            { fromStatus: 'NEW', toStatus: 'IN_PROGRESS', actorId: staff.id },
          ],
        },
      },
    });

    // Bob: one completed request.
    await tx.request.create({
      data: {
        householdId: oak.id,
        createdById: bob.id,
        title: 'Hallway light flickers',
        description: 'The ceiling light in the upstairs hallway flickers when switched on.',
        priority: 'LOW',
        status: 'COMPLETE',
        history: {
          create: [
            { fromStatus: null, toStatus: 'NEW', actorId: bob.id },
            { fromStatus: 'NEW', toStatus: 'IN_PROGRESS', actorId: staff.id },
            { fromStatus: 'IN_PROGRESS', toStatus: 'COMPLETE', actorId: staff.id },
          ],
        },
      },
    });

    return { households: { maple, oak }, users: { alice, bob, staff } };
  });
}
