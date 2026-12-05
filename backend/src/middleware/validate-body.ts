import type { RequestHandler } from 'express';
import type { z } from 'zod';
import { AppError } from '../errors/app-error.ts';

export const validateBody =
  (schema: z.ZodType): RequestHandler =>
  (req, _res, next) => {
    if (!req.is('application/json')) {
      throw new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Content-Type must be application/json');
    }

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        details[issue.path.join('.') || 'body'] ??= issue.message;
      }
      throw new AppError(422, 'VALIDATION_FAILED', 'Validation failed', details);
    }

    req.body = parsed.data;
    next();
  };
