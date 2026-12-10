import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '@vellamore/shared';

export interface TokenConfig {
  secret: string;
  expiresIn: string;
}

export interface TokenClaims {
  sub: string;
  role: Role;
}

export function signToken(config: TokenConfig, claims: TokenClaims): string {
  return jwt.sign({ role: claims.role }, config.secret, {
    subject: claims.sub,
    expiresIn: config.expiresIn as SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

/** Returns the user id from a valid token, or null if the token is invalid or expired. */
export function verifyToken(config: TokenConfig, token: string): string | null {
  try {
    const payload = jwt.verify(token, config.secret, { algorithms: ['HS256'] });
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}
