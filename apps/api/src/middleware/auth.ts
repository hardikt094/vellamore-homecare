import type { NextFunction, Request, Response } from 'express';
import type { PublicUser, Role } from '@vellamore/shared';
import type { PrismaClient } from '../db/client';
import { forbidden, unauthenticated } from '../lib/errors';
import { verifyToken, type TokenConfig } from '../lib/tokens';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

/**
 * Verifies the bearer token, then loads the user from the database so that
 * role and household always come from the current record, not from the token.
 */
export function authenticate(prisma: PrismaClient, tokens: TokenConfig) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw unauthenticated();

    const userId = verifyToken(tokens, token);
    if (!userId) throw unauthenticated('Your session has expired. Please sign in again.');

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true, householdId: true },
    });
    if (!user) throw unauthenticated();

    req.user = user;
    next();
  };
}

export function requireRole(role: Role) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.user?.role !== role) throw forbidden();
    next();
  };
}

/** Use inside handlers that run after `authenticate`. */
export function currentUser(req: Request): PublicUser {
  if (!req.user) throw unauthenticated();
  return req.user;
}
