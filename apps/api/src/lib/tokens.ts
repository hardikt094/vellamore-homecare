import jwt, { type SignOptions } from 'jsonwebtoken';

export interface TokenConfig {
  secret: string;
  expiresIn: string;
}

// The token carries only the user id. Role and household are loaded from the
// database on every request, so a role change takes effect immediately.
export interface TokenClaims {
  sub: string;
}

export function signToken(config: TokenConfig, claims: TokenClaims): string {
  return jwt.sign({}, config.secret, {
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
