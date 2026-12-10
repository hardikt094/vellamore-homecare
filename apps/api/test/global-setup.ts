import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';

/** Builds a fresh test database from the real migrations before the suite runs. */
export default function setup() {
  for (const suffix of ['', '-journal', '-wal', '-shm'])
    rmSync(`test.db${suffix}`, { force: true });
  execSync('prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  });
}
