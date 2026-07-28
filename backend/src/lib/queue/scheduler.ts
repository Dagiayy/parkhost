import { getQueue } from './index';
import { logger } from '../logger';

const FIVE_MINUTES_MS = 5 * 60 * 1000;

/**
 * Registers every repeatable (cron-style) job. Called once from the worker process at
 * startup - upsertJobScheduler is idempotent, so restarting the worker never creates
 * duplicate schedules.
 *
 * Only capacity-reconciliation is registered today because it's the only repeatable job
 * with a real processor. overstay-detection and settlement-calculation are also
 * conceptually repeatable (see definitions.ts) but stay unregistered until the models
 * they depend on (ParkingSession, Payment) exist - scheduling a sweep with nothing to
 * sweep would just be log noise running forever in production.
 */
export async function registerRepeatableJobs(): Promise<void> {
  await getQueue('capacity-reconciliation').upsertJobScheduler(
    'capacity-reconciliation:sweep',
    { every: FIVE_MINUTES_MS },
    { name: 'sweep-all-facilities', data: {} },
  );

  logger.info('Repeatable job schedulers registered');
}
