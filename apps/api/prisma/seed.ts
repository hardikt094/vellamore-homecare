import 'dotenv/config';
import { createPrismaClient } from '../src/db/client';
import { DEMO_PASSWORD, DEMO_USERS, seedDatabase } from '../src/db/seed-data';

const prisma = createPrismaClient(process.env.DATABASE_URL ?? 'file:./dev.db');

try {
  await seedDatabase(prisma);
  console.log('Seeded demo data. Demo password for all accounts:', DEMO_PASSWORD);
  for (const user of Object.values(DEMO_USERS)) console.log(`  - ${user.email}`);
} finally {
  await prisma.$disconnect();
}
