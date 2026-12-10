import { Router, type RequestHandler } from 'express';
import bcrypt from 'bcryptjs';
import { loginSchema, type LoginResponse, type PublicUser } from '@vellamore/shared';
import type { PrismaClient } from '../../db/client';
import { AppError } from '../../lib/errors';
import { parseOrThrow } from '../../lib/validate';
import { signToken, type TokenConfig } from '../../lib/tokens';
import { currentUser } from '../../middleware/auth';

// Compared against when the email is unknown, so both paths take similar time.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', 10);

export function authRoutes(deps: {
  prisma: PrismaClient;
  tokens: TokenConfig;
  authenticate: RequestHandler;
  loginLimiter: RequestHandler;
}) {
  const router = Router();

  router.post('/login', deps.loginLimiter, async (req, res) => {
    const { email, password } = parseOrThrow(loginSchema, req.body);

    const user = await deps.prisma.user.findUnique({ where: { email } });
    const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordOk) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    const publicUser: PublicUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      householdId: user.householdId,
    };
    const body: LoginResponse = {
      token: signToken(deps.tokens, { sub: user.id, role: user.role }),
      user: publicUser,
    };
    res.json(body);
  });

  router.get('/me', deps.authenticate, (req, res) => {
    res.json({ user: currentUser(req) });
  });

  return router;
}
