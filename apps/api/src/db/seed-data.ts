import bcrypt from 'bcryptjs';
import type { PrismaClient } from './client';

/** Synthetic demo data only. All accounts share one demo password. */
export const DEMO_PASSWORD = 'Password123!';

export const DEMO_USERS = {
  alice: { email: 'alice@example.com', name: 'Alice Morgan' },
  bob: { email: 'bob@example.com', name: 'Bob Chen' },
  staff: { email: 'staff@example.com', name: 'Sam Patel' },
} as const;

/** Clears all data and inserts the demo households, users, and requests. */
export async function seedDatabase(prisma: PrismaClient) {
  await prisma.statusEvent.deleteMany();
  await prisma.request.deleteMany();
  await prisma.user.deleteMany();
  await prisma.household.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const maple = await prisma.household.create({ data: { name: '12 Maple Street' } });
  const oak = await prisma.household.create({ data: { name: '48 Oak Avenue' } });

  const alice = await prisma.user.create({
    data: { ...DEMO_USERS.alice, passwordHash, role: 'HOMEOWNER', householdId: maple.id },
  });
  const bob = await prisma.user.create({
    data: { ...DEMO_USERS.bob, passwordHash, role: 'HOMEOWNER', householdId: oak.id },
  });
  const staff = await prisma.user.create({
    data: { ...DEMO_USERS.staff, passwordHash, role: 'STAFF' },
  });

  // Alice: one new request and one in progress.
  await prisma.request.create({
    data: {
      householdId: maple.id,
      createdById: alice.id,
      title: 'Kitchen tap is leaking',
      description: 'The cold tap in the kitchen drips constantly, even when fully closed.',
      priority: 'HIGH',
      history: { create: [{ fromStatus: null, toStatus: 'NEW', actorId: alice.id }] },
    },
  });
  await prisma.request.create({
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
  await prisma.request.create({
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
}
