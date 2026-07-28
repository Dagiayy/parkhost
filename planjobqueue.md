# Background Job Queue — Implementation Record

## What was built

BullMQ on Redis (`backend/src/lib/queue/`), matching the "Sidekiq/Celery for Node" role — Redis was already a hard dependency (`ioredis`, `REDIS_URL`, `lib/redis.ts`), so this adds one library rather than a second piece of infrastructure. Eight **named queues**, not one generic queue, each with its own `attempts`/`backoff`/`concurrency` in `lib/queue/definitions.ts`:

| Queue | Backing model today | Retry policy | Why |
|---|---|---|---|
| `booking-expiry` | none (Booking) | 5x exponential, 5s base | delayed one-shot, retries are for infra blips |
| `no-show-expiry` | none (Booking) | 5x exponential, 5s base | same shape as booking-expiry |
| `overstay-detection` | none (ParkingSession) | 3x fixed, 30s | repeatable sweep — a missed tick just waits for the next one |
| `notification-delivery` | — (log sender) | 8x exponential, 2s, rate-limited 20/s | highest volume, flakiest external dependency (SMS/push) |
| `offline-sync-reconciliation` | none | 5x exponential, 10s, concurrency 3 | idempotency-key writes — kept low-concurrency to avoid racing conflicting batches |
| `settlement-calculation` | none (Payment/Booking) | 2x fixed, 60s, concurrency 1 | heavy aggregation, a stuck run should surface not retry silently |
| `refund-processing` | none (Payment) | 6x exponential, 15s | external payment gateway, must ride out provider outages |
| `capacity-reconciliation` | `ParkingSpot` ✅ | 2x fixed, 15s | cheap, idempotent recompute-and-set |

## Real vs. stub

Same situation as `planobjectstorage.md`: the schema only has `User`, `Company`, `ParkingSpot`, `RefreshToken`, `AuditLog`, `StoredObject` — no `Booking`, `ParkingSession`, `Payment`, or offline-write model yet. Rather than block on those:

- **`capacity-reconciliation`** is fully real: registered as a repeatable job (every 5 min, `lib/queue/scheduler.ts`) that calls the existing `reconcileCapacityCache()` from `capacity.service.ts` for every approved facility. This is the safety net behind the "Redis is a mirror, Postgres is truth" contract already documented in `lib/redis.ts` — smoke-tested against the local docker-compose Postgres/Redis and confirmed working.
- **`notification-delivery`** is fully real, backed by a small `NotificationSender` interface (`lib/notify/`) with one implementation today — `LogNotificationSender`, which logs instead of calling a real SMS/push provider (none is wired up yet — no Twilio/Africa's Talking/FCM credentials exist). Swapping in a real provider is a new file + a one-line change in `getNotificationSender()`, not a rewrite. Wired to a real producer: `parkingSpot.service.ts` now enqueues a notification when an admin approves or rejects a spot. Smoke-tested end to end (enqueue → worker → log sender).
- The other six queues have typed payload interfaces and a processor that logs a warning and no-ops — dormant infrastructure with the contract already defined, waiting on their model. `overstay-detection` and `settlement-calculation` are conceptually repeatable too but aren't auto-scheduled yet (see comment in `scheduler.ts`) — scheduling a sweep with nothing to sweep would just run forever doing nothing.

## "Flexible to upgrade to production"

- **Separate worker process** (`backend/src/worker.ts`, `npm run worker` / `npm run worker:start`) — not folded into `server.ts`. In production this scales independently of the API (more worker replicas under load; API deploys don't interrupt in-flight jobs). `docker-compose.yml` now has a `worker` service alongside `backend`.
- **Dedicated Redis connection** (`lib/queue/connection.ts`) with the connection options BullMQ actually needs (`maxRetriesPerRequest: null`), separate from the app's cache connection in `lib/redis.ts` — the two must never share a client. `QUEUE_REDIS_URL` env var lets production point workers at a different Redis/Redis Cluster instance than the app cache, with no code change; defaults to `REDIS_URL` for local dev.
- **`QUEUE_PREFIX`** namespaces every queue's Redis keys, so a shared staging Redis (or multiple environments) can't collide.
- Retry/backoff/concurrency live in one config object (`definitions.ts`), not scattered across call sites — tuning for production load is a data change, not a code change.

## Not done

- No `dispute-sla-escalation` or `booking-reminder` queues — considered, but both are pure stubs on top of already-stub models (`Dispute`, `Booking`) with no explicit request behind them; adding speculative queues with zero backing felt like the wrong tradeoff. Worth revisiting once `Booking`/`Dispute` exist.
- The `worker` service in `docker-compose.yml` doesn't run its own migration step — it currently relies on the `backend` container's startup command (`prisma migrate deploy`) finishing first via `depends_on: backend`. That's a real race in a multi-node/production rollout, not just a dev nicety — production needs a dedicated migration step (job/init-container) before either `backend` or `worker` starts, same caveat noted for the `worker`/`backend` split generally.
