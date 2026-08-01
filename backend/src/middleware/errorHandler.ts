import { NextFunction, Request, Response } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';
import { logger } from '../lib/logger';
import { captureException } from '../lib/errorTracking';
import { AuthError } from '../modules/auth/auth.service';
import { AppError } from '../lib/errors';

/** Centralized handler: never leak stack traces or internals to clients. */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  // AuthError/AppError/MulterError/ZodError are expected control flow (a validation
  // failure, a 404, a bad token) - not exceptional, so they're never sent to error
  // tracking. Only a genuine 5xx - the operation didn't complete for a reason the caller
  // couldn't have prevented - is worth paging someone about.
  if (err instanceof AuthError) {
    return res.status(err.status).json({ error: 'AuthError', message: err.message });
  }

  if (err instanceof AppError) {
    if (err.status >= 500) captureException(err, { extra: { path: req.path } });
    return res.status(err.status).json({ error: 'AppError', message: err.message });
  }

  if (err instanceof MulterError) {
    return res.status(400).json({ error: 'ValidationError', message: err.message });
  }

  // Same shape validateBody/validateQuery already return for a safeParse failure - this
  // is the backstop for handlers (modules/bookings, modules/sessions) that call
  // schema.parse() directly inside a try/catch instead of going through that middleware;
  // without this, a validation failure there fell through to the generic 500 branch
  // below instead of a proper 400.
  if (err instanceof ZodError) {
    const details = err.flatten().fieldErrors;
    const message = Object.values(details).flat().find((m): m is string => !!m) ?? 'Invalid request';
    return res.status(400).json({ error: 'ValidationError', message, details });
  }

  logger.error({ err, path: req.path }, 'Unhandled error');
  captureException(err, { extra: { path: req.path, method: req.method } });
  res.status(500).json({ error: 'InternalServerError', message: 'Something went wrong' });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: 'NotFound', message: `No route for ${req.method} ${req.path}` });
}
