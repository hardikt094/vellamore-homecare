import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Default keeps `prisma generate` working on a fresh clone without a .env file.
    url: process.env.DATABASE_URL ?? 'file:./dev.db',
  },
});
