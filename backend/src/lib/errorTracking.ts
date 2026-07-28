import * as Sentry from '@sentry/node';
import { env } from '../config/env';
import { logger } from './logger';
import { getLogContext } from './logContext';

// No performance/tracing instrumentation on purpose - this is error tracking only
// (tracesSampleRate is left unset, which disables it). Sentry's SDK already no-ops
// captureException/captureMessage internally when dsn is unset, so every environment
// can call this module unconditionally; SENTRY_DSN is what actually turns it on.
Sentry.init({
  dsn: env.SENTRY_DSN,
  environment: env.APP_ENV,
  release: process.env.npm_package_version,
});

if (env.SENTRY_DSN) {
  logger.info({ environment: env.APP_ENV }, 'Error tracking (Sentry) initialized');
} else {
  logger.warn('SENTRY_DSN not set - errors are logged locally only, not sent to Sentry');
}

interface CaptureOptions {
  tags?: Record<string, string | number | boolean>;
  extra?: Record<string, unknown>;
}

// Every captured exception/message carries the same request_id/actor_id/company_id/
// facility_id as the structured logs (lib/logContext) - one correlation key across
// both systems, so a Sentry issue and its surrounding log lines are trivially joinable.
function contextTags(): Record<string, string> {
  const ctx = getLogContext();
  return {
    ...(ctx.requestId && { request_id: ctx.requestId }),
    ...(ctx.actorId && { actor_id: ctx.actorId }),
    ...(ctx.companyId && { company_id: ctx.companyId }),
    ...(ctx.facilityId && { facility_id: ctx.facilityId }),
  };
}

export function captureException(err: unknown, options?: CaptureOptions): void {
  Sentry.captureException(err, {
    tags: { ...contextTags(), ...options?.tags },
    extra: options?.extra,
  });
}

export function captureMessage(message: string, level: Sentry.SeverityLevel, options?: CaptureOptions): void {
  Sentry.captureMessage(message, {
    level,
    tags: { ...contextTags(), ...options?.tags },
    extra: options?.extra,
  });
}
