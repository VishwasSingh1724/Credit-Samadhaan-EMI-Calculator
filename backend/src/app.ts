import cors from 'cors';
import express, { Router, type Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import type { Logger } from 'pino';
import swaggerUi from 'swagger-ui-express';
import type { Env } from './config/env.ts';
import { openApiDocument } from './docs/openapi.ts';
import { AppError } from './errors/app-error.ts';
import { docsAuth } from './middleware/docs-auth.ts';
import { errorHandler, notFound } from './middleware/error-handler.ts';
import { originGuard } from './middleware/origin-guard.ts';
import { requestLogger } from './middleware/request-logger.ts';
import { emiRouter } from './modules/emi/emi.routes.ts';
import { healthRouter } from './modules/health/health.routes.ts';

export function createApp(env: Env, logger: Logger): Express {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(requestLogger(logger), helmet());
  app.use('/health', healthRouter);
  app.use(['/docs', '/openapi.json'], ...docsAuth(env));
  app.get('/openapi.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  const api = Router();
  api.use(
    cors({
      origin: env.CORS_ORIGINS,
      methods: ['POST'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    }),
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: () => {
        throw new AppError(429, 'RATE_LIMITED', 'Too many requests, please try again shortly');
      },
    }),
    originGuard(env),
    express.json({ limit: '1kb' }),
  );
  api.use('/v1/emi', emiRouter);
  api.use(notFound);
  app.use('/api', api);

  app.use(notFound, errorHandler);

  return app;
}
