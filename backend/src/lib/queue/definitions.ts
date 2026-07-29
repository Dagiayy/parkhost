import { JobsOptions } from 'bullmq';

// Named queues, not one generic queue, so retry/backoff/concurrency can differ per job
// type - a flaky SMS provider and a Postgres row-lock conflict fail for different
// reasons and shouldn't share a policy. See jobs/ for the processor behind each name and
// planjobqueue.md for which of these are wired to real producers today.
export const QUEUE_NAMES = [
  // Time-triggered booking-state transitions (Business Rules #1, #5, #6 in CLAUDE.md).
  'booking-expiry',
  'no-show-expiry',
  // Phase 9: one-shot reminders scheduled alongside booking-expiry/no-show-expiry -
  // fires a notification, never mutates booking state itself.
  'hold-expiry-reminder',
  'arrival-reminder',
  // Periodic scan for sessions running past their expected checkout (Rule #7 - must
  // alert before the next reservation on that space is affected).
  'overstay-detection',
  // Push/SMS/in-app fan-out (CLAUDE.md §7).
  'notification-delivery',
  // Applies queued offline writes with idempotency-key dedup (Rule #8).
  'offline-sync-reconciliation',
  // Commission/settlement report generation (§8 Admin Dashboard MVP).
  'settlement-calculation',
  // Executes an already-admin-approved refund against the payment provider (Rule #9 -
  // approval itself is a synchronous admin action, never queued; only the payout is).
  'refund-processing',
  // Corrects Redis-mirrored capacity counts against Postgres, the source of truth (see
  // lib/redis.ts and modules/capacity/capacity.service.ts) - the safety net behind
  // Rule #1's "no eventual consistency" guarantee, not a substitute for it.
  'capacity-reconciliation',
  // Phase 12: nightly per-facility report aggregation - every admin/manager report reads
  // DailyFacilityStats, never Booking/Payment/ParkingSession directly.
  'daily-stats-aggregation',
] as const;

export type QueueName = (typeof QUEUE_NAMES)[number];

export interface QueueDefinition {
  defaultJobOptions: JobsOptions;
  concurrency: number;
  /** BullMQ Worker rate limiter - only set for queues that call a rate-limited external provider. */
  limiter?: { max: number; duration: number };
}

const keepHistory: Pick<JobsOptions, 'removeOnComplete' | 'removeOnFail'> = {
  removeOnComplete: { age: 24 * 60 * 60, count: 1000 },
  removeOnFail: { age: 7 * 24 * 60 * 60 },
};

export const QUEUE_DEFINITIONS: Record<QueueName, QueueDefinition> = {
  'booking-expiry': {
    // Delayed, one-shot job scheduled at booking creation (now + hold timeout). Retries
    // are for transient infra failures, not business logic, so a short exponential
    // backoff is enough.
    defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 5_000 }, ...keepHistory },
    concurrency: 5,
  },
  'no-show-expiry': {
    // Same shape as booking-expiry: delayed at (reservation start + grace period).
    defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 5_000 }, ...keepHistory },
    concurrency: 5,
  },
  'hold-expiry-reminder': {
    defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 5_000 }, ...keepHistory },
    concurrency: 5,
  },
  'arrival-reminder': {
    defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 5_000 }, ...keepHistory },
    concurrency: 5,
  },
  'overstay-detection': {
    // Repeatable sweep, not per-booking - a missed tick just means the next one catches
    // up, so a fixed short backoff beats exponential here.
    defaultJobOptions: { attempts: 3, backoff: { type: 'fixed', delay: 30_000 }, ...keepHistory },
    concurrency: 2,
  },
  'notification-delivery': {
    // Highest volume queue and the most retry-worthy: push/SMS providers are flaky by
    // nature. Rate-limited to stay under typical SMS-provider throughput caps.
    defaultJobOptions: { attempts: 8, backoff: { type: 'exponential', delay: 2_000 }, ...keepHistory },
    concurrency: 10,
    limiter: { max: 20, duration: 1000 },
  },
  'offline-sync-reconciliation': {
    // Idempotency-key-checked writes (Rule #8) - lower concurrency than notification
    // delivery on purpose, to keep conflicting offline batches from racing each other.
    defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 10_000 }, ...keepHistory },
    concurrency: 3,
  },
  'settlement-calculation': {
    // Heavy aggregation job, typically one run per facility per period - low
    // concurrency, few attempts (a stuck run should surface, not retry silently).
    defaultJobOptions: { attempts: 2, backoff: { type: 'fixed', delay: 60_000 }, ...keepHistory },
    concurrency: 1,
  },
  'refund-processing': {
    // Calls an external payment/mobile-money gateway - generous exponential backoff to
    // ride out provider outages, since refunds must never silently drop.
    defaultJobOptions: { attempts: 6, backoff: { type: 'exponential', delay: 15_000 }, ...keepHistory },
    concurrency: 3,
  },
  'capacity-reconciliation': {
    // Cheap, idempotent recompute-and-set - low attempts, short fixed backoff.
    defaultJobOptions: { attempts: 2, backoff: { type: 'fixed', delay: 15_000 }, ...keepHistory },
    concurrency: 5,
  },
  'daily-stats-aggregation': {
    // One run per night, idempotent (upserts by facilityId+date so a retry never
    // double-counts) - low attempts, a stuck run should surface rather than retry silently.
    defaultJobOptions: { attempts: 2, backoff: { type: 'fixed', delay: 60_000 }, ...keepHistory },
    concurrency: 1,
  },
};
