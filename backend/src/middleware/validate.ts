import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

/** Validates and replaces req.body with the parsed, coerced result - never trust client-side validation alone. */
export function validateBody(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({
        error: 'ValidationError',
        details: result.error.flatten().fieldErrors,
      });
    }
    req.body = result.data;
    next();
  };
}
