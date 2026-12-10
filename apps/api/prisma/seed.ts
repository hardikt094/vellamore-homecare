import 'dotenv/config';
import { createPrismaClient } from '../src/db/client';
import { DEMO_PASSWORD, DEMO_USERS, hasDemoData, seedDatabase } from '../src/db/seed-data';

const prisma = createPrismaClient(process.env.DATABASE_URL ?? 'file:./dev.db');

// Seeding only adds data: it never deletes accounts or requests people have created.
try {
  if (await hasDemoData(prisma)) {
    console.log('Demo data already present, nothing changed. Run `pnpm db:reset` to start over.');
  } else {
    await seedDatabase(prisma);
    console.log('Seeded demo data. Demo password for all accounts:', DEMO_PASSWORD);
    for (const user of Object.values(DEMO_USERS)) console.log(`  - ${user.email}`);
  }
} finally {
  await prisma.$disconnect();
}
