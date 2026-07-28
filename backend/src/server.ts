import './lib/errorTracking';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';
import { captureException } from './lib/errorTracking';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`ParkSpot API listening on port ${env.PORT} [${env.NODE_ENV}]`);
});

function shutdown(signal: string) {
  logger.info(`${signal} received, shutting down gracefully`);
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// A crash that reaches here bypassed every try/catch and the Express error handler -
// exactly the kind of thing you'd otherwise only notice from a "why did the process
// restart" gap in a dashboard. Report it, then let the process exit (its state is no
// longer trustworthy) rather than attempting to keep serving requests.
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
  captureException(reason);
});
process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception - exiting');
  captureException(err);
  process.exit(1);
});
