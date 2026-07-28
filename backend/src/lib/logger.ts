import pino from 'pino';
import { env } from '../config/env';
import { getLogContext } from './logContext';

// pino-pretty is a devDependency on purpose (real prod images shouldn't ship it) -
// so only use it when it's actually resolvable, not just because NODE_ENV says "development".
// A container built from the production Dockerfile stage never has it, even in a dev/demo compose stack.
function resolvePrettyTransport() {
  if (env.isProduction) return undefined;
  try {
    require.resolve('pino-pretty');
    return { target: 'pino-pretty', options: { colorize: true } };
  } catch {
    return undefined;
  }
}

// Injects request_id/actor_id/company_id/facility_id (whichever are currently set via
// lib/logContext) into every log line on every logger derived from this instance,
// including pino-http's per-request child loggers - mixin runs on every log call
// regardless of which child logger triggered it. This is what makes "filter by
// facility_id" possible without passing a context object through every function.
function contextMixin() {
  const ctx = getLogContext();
  return {
    ...(ctx.requestId && { request_id: ctx.requestId }),
    ...(ctx.actorId && { actor_id: ctx.actorId }),
    ...(ctx.companyId && { company_id: ctx.companyId }),
    ...(ctx.facilityId && { facility_id: ctx.facilityId }),
    ...(ctx.queue && { queue: ctx.queue }),
    ...(ctx.jobName && { job_name: ctx.jobName }),
  };
}

export const logger = pino({
  level: env.isProduction ? 'info' : 'debug',
  redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.passwordHash'],
  transport: resolvePrettyTransport(),
  mixin: contextMixin,
});
