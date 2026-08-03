import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

/** Validates and replaces req.body with the parsed, coerced result - never trust client-side validation alone. */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.flatten().fieldErrors;
      const message = Object.values(details).flat().find((m): m is string => !!m) ?? 'Invalid request';
      return res.status(400).json({ error: 'ValidationError', message, details });
    }
    req.body = result.data;
    next();
  };
}

/** Same as validateBody, but for the query string - req.query is reassigned with the parsed result. */
export function validateQuery(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const details = result.error.flatten().fieldErrors;
      const message = Object.values(details).flat().find((m): m is string => !!m) ?? 'Invalid request';
      return res.status(400).json({ error: 'ValidationError', message, details });
    }
    req.query = result.data;
    next();
  };
}
