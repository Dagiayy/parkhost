import { AsyncLocalStorage } from 'async_hooks';

// Every field here becomes a top-level snake_case tag on every log line and every
// Sentry event emitted while it's active (see logger.ts's mixin and errorTracking.ts) -
// this is what lets you filter logs/errors by facility when debugging a capacity
// dispute, without threading a context object through every function signature.
export interface LogContext {
  requestId?: string;
  actorId?: string;
  companyId?: string;
  facilityId?: string;
  queue?: string;
  jobName?: string;
}

const storage = new AsyncLocalStorage<LogContext>();

/**
 * Starts (or extends) a scoped context for everything that happens inside `fn`,
 * including later async continuations (event listeners, awaited calls) - not just the
 * synchronous call. Merges with whatever context is already active, so nested calls
 * compose instead of clobbering the parent. Use this over setLogContext() whenever
 * multiple concurrent branches need their own values (e.g. Promise.all over several
 * facilities) - setLogContext() mutates one shared store and would race across branches.
 */
export function runWithLogContext<T>(patch: LogContext, fn: () => T): T {
  const merged = { ...(storage.getStore() ?? {}), ...patch };
  return storage.run(merged, fn);
}

/**
 * Mutates the currently active context in place. Safe for a single sequential
 * continuation (one HTTP request, one job) once its own runWithLogContext/requestContext
 * scope is already established - unsafe across concurrent branches (see above). A no-op
 * if no scope is active (e.g. called outside a request or job).
 */
export function setLogContext(patch: LogContext): void {
  const store = storage.getStore();
  if (store) Object.assign(store, patch);
}

export function getLogContext(): LogContext {
  return storage.getStore() ?? {};
}
