import type { RequestHandler } from 'express';
import type { Env } from '../config/env.ts';
import { AppError } from '../errors/app-error.ts';

// CORS only stops browsers reading a reply; this stops the request being served at all.
// Non-browser clients can forge Origin, so rate limiting still matters.
export function originGuard({ NODE_ENV, CORS_ORIGINS }: Env): RequestHandler {
  const allowed = new Set(CORS_ORIGINS);
  // Production fails closed: an empty list allows nobody.
  const enforced = NODE_ENV === 'production' || allowed.size > 0;

  return (req, _res, next) => {
    if (enforced && !allowed.has(req.get('origin') ?? '')) {
      throw new AppError(403, 'ORIGIN_NOT_ALLOWED', 'Origin not allowed');
    }
    next();
  };
}
