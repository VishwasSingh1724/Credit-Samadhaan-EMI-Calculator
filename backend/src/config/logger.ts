import { pino, type Logger } from 'pino';
import type { Env } from './env.ts';

export function createLogger({ LOG_LEVEL, NODE_ENV }: Env): Logger {
  return pino({
    level: LOG_LEVEL,
    ...(NODE_ENV === 'development' && { transport: { target: 'pino-pretty' } }),
  });
}
