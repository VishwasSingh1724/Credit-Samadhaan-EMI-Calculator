import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Env } from '../config/env.ts';
import { AppError } from '../errors/app-error.ts';

const digest = (value: string) => createHash('sha256').update(value).digest();

// Basic auth password; the username is ignored.
function passwordOf(header = ''): string {
  const [scheme, encoded = ''] = header.split(' ');
  if (scheme !== 'Basic') return '';
  const credentials = Buffer.from(encoded, 'base64').toString();
  return credentials.slice(credentials.indexOf(':') + 1);
}

export function docsAuth({ NODE_ENV, DOCS_PASSWORD }: Env): RequestHandler[] {
  if (!DOCS_PASSWORD) {
    // Production never exposes unprotected docs.
    return [
      (_req, _res, next) => {
        if (NODE_ENV === 'production') throw new AppError(404, 'NOT_FOUND', 'Route not found');
        next();
      },
    ];
  }

  const expected = digest(DOCS_PASSWORD);

  return [
    // Only failures count, which slows password guessing without limiting real use.
    rateLimit({
      windowMs: 15 * 60_000,
      limit: 20,
      skipSuccessfulRequests: true,
      handler: () => {
        throw new AppError(429, 'RATE_LIMITED', 'Too many attempts, please try again later');
      },
    }),
    (req, res, next) => {
      // Hashing gives equal lengths, as the constant-time comparison requires.
      if (!timingSafeEqual(digest(passwordOf(req.get('authorization'))), expected)) {
        res.set('WWW-Authenticate', 'Basic realm="API docs", charset="UTF-8"');
        throw new AppError(401, 'UNAUTHORIZED', 'Password required');
      }
      next();
    },
  ];
}
