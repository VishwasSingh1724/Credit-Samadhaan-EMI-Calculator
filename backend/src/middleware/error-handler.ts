import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors/app-error.ts';

export const notFound: RequestHandler = () => {
  throw new AppError(404, 'NOT_FOUND', 'Route not found');
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  // body-parser errors expose a 4xx status.
  const status = error instanceof Error && 'status' in error ? Number(error.status) : 500;
  return status >= 400 && status < 500
    ? new AppError(status, 'INVALID_BODY', 'Invalid request body')
    : new AppError(500, 'INTERNAL_ERROR', 'Internal server error');
}

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, code, message, details } = toAppError(error);
  if (status >= 500) req.log.error({ err: error }, 'Unhandled error');

  res.status(status).json({ error: { code, message, details, requestId: req.id } });
};
