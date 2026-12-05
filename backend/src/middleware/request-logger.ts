import { randomUUID } from 'node:crypto';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';

// Caller-supplied IDs end up in logs, so only accept a safe shape.
const SAFE_ID = /^[\w-]{1,64}$/;

export const requestLogger = (logger: Logger) =>
  pinoHttp({
    logger,
    // Full headers are noise and risk logging personal data.
    serializers: {
      req: ({ id, method, url }: { id: string; method: string; url: string }) => ({
        id,
        method,
        url,
      }),
      res: ({ statusCode }: { statusCode: number }) => ({ statusCode }),
    },
    autoLogging: { ignore: (req) => req.url === '/health' },
    genReqId: (req, res) => {
      const incoming = req.headers['x-request-id'];
      const id = typeof incoming === 'string' && SAFE_ID.test(incoming) ? incoming : randomUUID();
      res.setHeader('x-request-id', id);
      return id;
    },
  });
