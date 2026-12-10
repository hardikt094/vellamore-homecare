// Creates apps/api/.env from .env.example on first setup so reviewers have one less step.
import { copyFileSync, existsSync } from 'node:fs';

if (!existsSync('.env')) {
  copyFileSync('.env.example', '.env');
  console.log('Created apps/api/.env from .env.example');
}
