import { env } from './config/env';
import { createPrismaClient } from './db/client';
import { createApp } from './app';

const prisma = createPrismaClient(env.DATABASE_URL);

const app = createApp({
  prisma,
  tokens: { secret: env.JWT_SECRET, expiresIn: env.JWT_EXPIRES_IN },
  corsOrigin: env.CORS_ORIGIN,
});

const server = app.listen(env.PORT, () => {
  console.log(`API listening on http://localhost:${env.PORT}`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
