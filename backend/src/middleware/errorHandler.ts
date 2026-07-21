import { NextFunction, Request, Response } from 'express';
import { logger } from '../lib/logger';
import { AuthError } from '../modules/auth/auth.service';
import { AppError } from '../lib/errors';

/** Centralized handler: never leak stack traces or internals to clients. */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AuthError) {
    return res.status(err.status).json({ error: 'AuthError', message: err.message });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({ error: 'AppError', message: err.message });
  }

  logger.error({ err, path: req.path }, 'Unhandled error');
  res.status(500).json({ error: 'InternalServerError', message: 'Something went wrong' });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: 'NotFound', message: `No route for ${req.method} ${req.path}` });
}
