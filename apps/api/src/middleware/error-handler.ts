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

  req.log?.error({ err }, 'Unhandled error');
  const body: ApiErrorBody = {
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
  };
  res.status(500).json(body);
};
