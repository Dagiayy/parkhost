# Logging, Error Tracking & the Capacity Alert — Implementation Record

## Tagging every log line

`backend/src/lib/logContext.ts` — an `AsyncLocalStorage<LogContext>` holding `{ requestId, actorId, companyId, facilityId, queue, jobName }`. `backend/src/lib/logger.ts`'s pino instance gets a `mixin` function that reads the active context and injects it into **every** log call as top-level snake_case fields (`request_id`, `actor_id`, `company_id`, `facility_id`) — including calls made through `logger.child()` (pino-http's own per-request logger) and calls made from deep in the service layer that have no idea a request or job is even in progress. This is the mechanism: nothing had to change about how `logger.info(...)` is called anywhere in the codebase.

Two primitives, and they're not interchangeable:
- `setLogContext(patch)` — mutates the current context in place. Safe for one sequential continuation (one HTTP request, one job). Used by `requireAuth` (sets `actor_id`/`company_id` the moment a token verifies) and by `capacity.service.ts` (sets `facility_id` at the top of every exported function).
- `runWithLogContext(patch, fn)` — creates a properly isolated, merged-with-parent branch. **Required** for concurrent fan-out — `capacityReconciliation.job.ts` processes every facility via `Promise.allSettled`, and using `setLogContext` there would have every concurrent branch clobbering the same shared `facility_id`. `requestContext.ts` and `worker.ts` also use this to establish the root context per HTTP request / per job.

Where each tag comes from:
- `request_id` — `middleware/requestContext.ts`, the first middleware in the chain (before `pinoHttp`, which reuses the same id via `genReqId` so there's exactly one id per request, not two). Reuses an inbound `X-Request-Id` if present (multi-hop correlation), otherwise generates one. Also echoed back as a response header. For background jobs, `worker.ts` reuses the same field for `job.id` — one correlation-id concept across both HTTP and job processing.
- `actor_id` / `company_id` — `middleware/auth.ts`'s `requireAuth`, right after the JWT verifies.
- `facility_id` — `capacity.service.ts` (all four exported functions) and `capacityReconciliation.job.ts` (per-facility, via `runWithLogContext` for the reason above). This is the one the request specifically called out ("you will need to filter by facility when debugging a capacity dispute") and it's verified working end to end (see below).

Verified against the live server: an authenticated request's log lines carry the real `actor_id`/`company_id`; a direct capacity mutation carries `facility_id`.

## Error tracking

`@sentry/node` (`backend/src/lib/errorTracking.ts`). `Sentry.init()` runs unconditionally at process startup (imported first in both `server.ts` and `worker.ts`) with `dsn: env.SENTRY_DSN` — the SDK safely no-ops internally when the DSN is unset, so every environment can call `captureException`/`captureMessage` without a feature flag or conditional. `SENTRY_DSN` is unset by default for local, required in the production env template, and gets its own project/DSN in staging (never share a DSN across environments, or a staging bug pages whoever's on call for production).

No performance/tracing instrumentation - `tracesSampleRate` is deliberately left unset. That's APM, not error tracking, and wasn't asked for.

`captureException`/`captureMessage` are thin wrappers, not a multi-backend abstraction like `lib/storage`/`lib/payments` - Sentry's SDK already handles the "no DSN configured" case internally, so there was nothing to build a fallback for. The wrapper's only job is tagging every captured event with the same `request_id`/`actor_id`/`company_id`/`facility_id` as the structured logs, so a Sentry issue and its surrounding log lines share one correlation key.

Wired into:
- `middleware/errorHandler.ts` - only genuine 5xx (unhandled exceptions, or an `AppError` explicitly constructed with a ≥500 status) are captured. `AuthError`/`AppError`/`MulterError` at their normal 4xx statuses are expected control flow (bad token, validation failure, 404) - not exceptional, so they don't page anyone.
- `server.ts` / `worker.ts` - `unhandledRejection` and `uncaughtException` handlers, so a crash that bypassed every try/catch and the Express error handler still gets reported before the process exits.
- `worker.ts`'s `worker.on('failed', ...)` - a job that exhausted its retries.

## The "capacity counter went negative" alert

`backend/src/lib/alerts.ts` - `alertCapacityCounterNegative()`, one function, two call sites:

1. **`capacity.service.ts`'s `mutateCapacity`** - the real-time path. The function already floored every write at 0 (`Math.max(0, current + delta)`) before this work, with a comment explaining why - but reaching that floor was completely silent. Nothing ever recorded *that* a double-release or miscounted delta had occurred, only that the resulting value got clamped away. Now, the exact condition that triggers the floor (`current + delta < 0`) logs at `error` and calls the alert before clamping.
2. **`capacityReconciliation.job.ts`'s repeatable sweep** - the second line of defense, for a negative value that reached Postgres via some path that bypassed `mutateCapacity` entirely (a raw SQL fix, a future bug in code that doesn't go through `capacity.service.ts`). This is the thing that turns "found in a monthly report" (the scenario named in the request) into "found within 5 minutes" - the sweep already runs on that schedule for Redis-mirror reconciliation (`planjobqueue.md`), so the check rides along for free.

Both paths log the event (with `facility_id`, `pool`, `current`, `delta`, `source`) and call `captureMessage(..., 'error', { tags: { alert: 'capacity-counter-negative', facility_id, pool, source } })`. The tag is explicit in `alerts.ts`, not left to rely on ambient log context - this is the one alert that must never silently lose its facility, since filtering by facility is the entire point.

**Verified against the live server and live Postgres**, not just read: called `releaseCapacity()` directly on a facility with `reservedOccupied: 0` (delta -1) and confirmed the `mutation` path fires with the correct facility id; force-set a facility's `walkInOccupied` to -1 via raw SQL and ran `processCapacityReconciliation()` and confirmed the `reconciliation-sweep` path fires and detects it.

### What "set up an alert rule" means without a real Sentry account

There's no Sentry project to configure a dashboard rule in. What's built: the event that a rule would match on is real, tagged, and proven to fire (above). What's still a manual step once a real Sentry project exists: create an **Issue Alert** — condition `tags.alert equals capacity-counter-negative`, action "notify immediately" (Slack/PagerDuty/email, whichever this team already uses for on-call). That's a five-minute dashboard task, not a code change, which is why it isn't something I could complete here.

### Considered and rejected: a Postgres CHECK constraint

A `CHECK (reservedOccupied >= 0 AND walkInOccupied >= 0)` constraint on `ParkingSpot` would make a negative value physically impossible at the DB layer - stronger than "detect and alert." Deliberately not added: `mutateCapacity`'s existing floor-at-0 is a considered design choice (the code comment already says so) to self-heal rather than hard-fail a request over a bug elsewhere. A CHECK constraint would change that failure mode from "clamp, alert, keep serving" to "reject the transaction" for any future write path - a bigger behavioral change than "add an alert," and one the request didn't ask for. Worth revisiting if a future write path ever needs to bypass `capacity.service.ts` legitimately (it shouldn't).

## Not done

- No third-party log-shipping SDK (Datadog agent, CloudWatch agent, etc.). Pino already writes structured JSON to stdout in every non-local environment (`logger.ts`'s existing `isProduction` transport check, unchanged) - that's the standard, infra-agnostic way to feed any log aggregator, and no specific vendor or hosting platform has been chosen (same reasoning as skipping `docker-compose.staging.yml` in `planenvironments.md`). "Centralized" here means "structured, tagged, and ready to ship," not "already shipped somewhere."
- `queue`/`job_name` tags exist in `logContext.ts`/the mixin (useful, cheap, came along with wiring `worker.ts`) but weren't explicitly asked for - mentioned in case they're surprising in log output.
