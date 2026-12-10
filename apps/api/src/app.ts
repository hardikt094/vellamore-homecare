import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { pinoHttp } from 'pino-http';
import type { PrismaClient } from './db/client';
import type { TokenConfig } from './lib/tokens';
import { AppError } from './lib/errors';
import { authenticate } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { authRoutes } from './modules/auth/auth.routes';
import { requestsRoutes } from './modules/requests/requests.routes';
import { requestsService } from './modules/requests/requests.service';

export interface AppOptions {
  prisma: PrismaClient;
  tokens: TokenConfig;
  corsOrigin: string;
  /** Disable logging and login rate limiting in tests. */
  isTest?: boolean;
  /** Override for tests that check the login rate limit itself. */
  loginRateLimit?: boolean;
}

export function createApp({
  prisma,
  tokens,
  corsOrigin,
  isTest = false,
  loginRateLimit = !isTest,
}: AppOptions) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  app.use(express.json({ limit: '20kb' }));
  // Never write bearer tokens to the logs.
  if (!isTest) app.use(pinoHttp({ redact: ['req.headers.authorization'] }));

  const auth = authenticate(prisma, tokens);
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skip: () => !loginRateLimit,
    handler: () => {
      throw new AppError(
        429,
        'RATE_LIMITED',
        'Too many sign-in attempts. Please wait and try again.',
      );
    },
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes({ prisma, tokens, authenticate: auth, loginLimiter }));
  app.use(
    '/api/requests',
    requestsRoutes({ service: requestsService(prisma), authenticate: auth }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
