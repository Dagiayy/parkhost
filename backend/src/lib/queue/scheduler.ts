import { getQueue } from './index';
import { logger } from '../logger';

const FIVE_MINUTES_MS = 5 * 60 * 1000;

/**
 * Registers every repeatable (cron-style) job. Called once from the worker process at
 * startup - upsertJobScheduler is idempotent, so restarting the worker never creates
 * duplicate schedules.
 *
 * capacity-reconciliation and overstay-detection (Phase 6 - Rule #7: alert *before* the
 * next reservation is affected) are registered because both have real processors now.
 * settlement-calculation stays unregistered until a Payment model exists - scheduling a
 * sweep with nothing to sweep would just be log noise running forever in production.
 */
export async function registerRepeatableJobs(): Promise<void> {
  await getQueue('capacity-reconciliation').upsertJobScheduler(
    'capacity-reconciliation:sweep',
    { every: FIVE_MINUTES_MS },
    { name: 'sweep-all-facilities', data: {} },
  );

  await getQueue('overstay-detection').upsertJobScheduler(
    'overstay-detection:sweep',
    { every: FIVE_MINUTES_MS },
    { name: 'sweep-checked-in-bookings', data: {} },
  );

  logger.info('Repeatable job schedulers registered');
}
