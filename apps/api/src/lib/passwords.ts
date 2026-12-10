import { createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';

const COST = 10;

/**
 * bcrypt only reads the first 72 bytes of its input, so a long password would be silently
 * truncated. Hashing it with SHA-256 first gives bcrypt a fixed 44-character input that
 * depends on every character of the password, so passwords can be any length.
 * Base64 keeps the input free of NUL bytes, which some bcrypt implementations stop at.
 */
const prehash = (password: string) => createHash('sha256').update(password).digest('base64');

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(prehash(password), COST);
}

/**
 * Accounts created before pre-hashing store bcrypt(password) instead, so fall back to that.
 * Both comparisons always run, so the time taken does not reveal which one matched.
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [current, legacy] = await Promise.all([
    bcrypt.compare(prehash(password), hash),
    bcrypt.compare(password, hash),
  ]);
  return current || legacy;
}

/** Compared against when the email is unknown, so both paths take similar time. */
export const DUMMY_HASH = bcrypt.hashSync(prehash('timing-safe-dummy-password'), COST);
