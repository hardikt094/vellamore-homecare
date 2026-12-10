import { Router, type RequestHandler } from 'express';
import bcrypt from 'bcryptjs';
import {
  loginSchema,
  registerSchema,
  type LoginResponse,
  type PublicUser,
  type RegisterResponse,
} from '@vellamore/shared';
import type { PrismaClient } from '../../db/client';
import { Prisma } from '../../generated/prisma/client.ts';
import { AppError } from '../../lib/errors';
import { parseOrThrow } from '../../lib/validate';
import { signToken, type TokenConfig } from '../../lib/tokens';
import { currentUser } from '../../middleware/auth';

// Compared against when the email is unknown, so both paths take similar time.
const DUMMY_HASH = bcrypt.hashSync('timing-safe-dummy-password', 10);

const emailTaken = () =>
  new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.', {
    email: ['An account with this email already exists.'],
  });

const toPublicUser = (user: PublicUser): PublicUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  householdId: user.householdId,
});

export function authRoutes(deps: {
  prisma: PrismaClient;
  tokens: TokenConfig;
  authenticate: RequestHandler;
  loginLimiter: RequestHandler;
}) {
  const router = Router();

  /**
   * Self-registration. Always creates a HOMEOWNER with a brand-new household, so a
   * new account can never join (and see) an existing household by typing its address.
   * No email verification yet (documented as a known issue).
   */
  router.post('/register', deps.loginLimiter, async (req, res) => {
    const { name, email, address, password } = parseOrThrow(registerSchema, req.body);

    if (await deps.prisma.user.findUnique({ where: { email }, select: { id: true } })) {
      throw emailTaken();
    }

    const passwordHash = await bcrypt.hash(password, 10);
    try {
      const user = await deps.prisma.$transaction(async (tx) => {
        const household = await tx.household.create({ data: { name: address } });
        return tx.user.create({
          data: { name, email, passwordHash, role: 'HOMEOWNER', householdId: household.id },
        });
      });
      const body: RegisterResponse = { user: toPublicUser(user) };
      res.status(201).json(body);
    } catch (error) {
      // Two signups with the same email at the same moment: the unique index decides.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw emailTaken();
      }
      throw error;
    }
  });

  router.post('/login', deps.loginLimiter, async (req, res) => {
    const { email, password } = parseOrThrow(loginSchema, req.body);

    const user = await deps.prisma.user.findUnique({ where: { email } });
    const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !passwordOk) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    const body: LoginResponse = {
      token: signToken(deps.tokens, { sub: user.id }),
      user: toPublicUser(user),
    };
    res.json(body);
  });

  router.get('/me', deps.authenticate, (req, res) => {
    res.json({ user: currentUser(req) });
  });

  return router;
}
