// Builds a fresh, throwaway database for end-to-end tests. Only ever touches e2e.db.
import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const env = { ...process.env, DATABASE_URL: 'file:./e2e.db' };
for (const suffix of ['', '-journal', '-wal', '-shm']) rmSync(`e2e.db${suffix}`, { force: true });
execSync('pnpm exec prisma migrate deploy', { env, stdio: 'inherit' });
execSync('pnpm exec prisma db seed', { env, stdio: 'inherit' });
