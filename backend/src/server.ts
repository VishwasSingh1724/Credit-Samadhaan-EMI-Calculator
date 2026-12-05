import { createApp } from './app.ts';
import { loadEnv } from './config/env.ts';
import { createLogger } from './config/logger.ts';

const SHUTDOWN_TIMEOUT_MS = 10_000;

const env = loadEnv();
const logger = createLogger(env);

const server = createApp(env, logger).listen(env.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, 'Failed to start');
    process.exit(1);
  }
  logger.info(`Listening on port ${env.PORT}`);
});

function shutdown(reason: string, exitCode: number) {
  logger.info({ reason }, 'Shutting down');
  // Hard stop if open connections refuse to drain.
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  server.close(() => process.exit(exitCode));
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    shutdown(signal, 0);
  });
}

process.once('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  shutdown('uncaughtException', 1);
});
