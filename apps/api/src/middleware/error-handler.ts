import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiErrorBody } from '@vellamore/shared';
import { AppError, notFound } from '../lib/errors';

export const notFoundHandler: RequestHandler = () => {
  throw notFound('Route not found.');
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof AppError) {
    const body: ApiErrorBody = {
      error: { code: err.code, message: err.message, details: err.details },
    };
    res.status(err.status).json(body);
    return;
  }

  // Malformed JSON body from express.json()
  if (err instanceof SyntaxError && 'body' in err) {
    const body: ApiErrorBody = {
      error: { code: 'VALIDATION_ERROR', message: 'Request body must be valid JSON.' },
    };
    res.status(400).json(body);
    return;
  }

  // Other body-parser errors (body too large, unsupported encoding) carry a 4xx status.
  const status = (err as { status?: unknown }).status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    const body: ApiErrorBody = {
      error: {
        code: status === 413 ? 'PAYLOAD_TOO_LARGE' : 'VALIDATION_ERROR',
        message: status === 413 ? 'Request body is too large.' : 'Request body could not be read.',
      },
    };
    res.status(status).json(body);
    return;
  }

  req.log?.error({ err }, 'Unhandled error');
  const body: ApiErrorBody = {
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  };
  res.status(500).json(body);
};
