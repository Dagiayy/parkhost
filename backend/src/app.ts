import { randomUUID } from 'crypto';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { env } from './config/env';
import { logger } from './lib/logger';
import { getLogContext } from './lib/logContext';
import { requestContext } from './middleware/requestContext';
import { authRouter } from './modules/auth/auth.routes';
import { companiesRouter } from './modules/companies/companies.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { facilitiesRouter } from './modules/facilities/facilities.routes';
import { usersRouter } from './modules/users/users.routes';
import { storageRouter } from './modules/storage/storage.routes';
import { auditRouter } from './modules/audit/audit.routes';
import { driversRouter } from './modules/drivers/drivers.routes';
import { vehiclesRouter } from './modules/vehicles/vehicles.routes';
import { bookingsRouter } from './modules/bookings/bookings.routes';
import { sessionsRouter } from './modules/sessions/sessions.routes';
import { paymentsRouter } from './modules/payments/payments.routes';
import { globalRateLimiter } from './middleware/rateLimit';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// Dev tooling (Flutter's `flutter run -d chrome`, Next's dev server, etc.) binds to a
// fresh random localhost port on every run, so a fixed allowlist entry can't keep up.
// In production there's no such churn, so we fall back to the explicit CORS_ORIGINS list.
const localDevOrigin = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function corsOriginCheck(origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) {
  // No Origin header means a non-browser caller (native mobile app, curl, server-to-server) -
  // CORS is a browser-enforced restriction and doesn't apply to those.
  if (!origin) return callback(null, true);
  if (env.corsOrigins.includes(origin)) return callback(null, true);
  if (!env.isProduction && localDevOrigin.test(origin)) return callback(null, true);
  callback(new Error(`Origin ${origin} is not allowed by CORS`));
}

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: corsOriginCheck,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  // Before pinoHttp: establishes the request_id that both pinoHttp's own access logs
  // and every business-logic log line (via logger.ts's mixin) share.
  app.use(requestContext);
  app.use(pinoHttp({ logger, genReqId: () => getLogContext().requestId ?? randomUUID() }));
  app.use(globalRateLimiter);

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/auth', authRouter);
  app.use('/api', companiesRouter);
  app.use('/api', dashboardRouter);
  app.use('/api', facilitiesRouter);
  app.use('/api', usersRouter);
  app.use('/api', storageRouter);
  app.use('/api', auditRouter);
  app.use('/api', driversRouter);
  app.use('/api', vehiclesRouter);
  app.use('/api', bookingsRouter);
  app.use('/api', sessionsRouter);
  app.use('/api', paymentsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
