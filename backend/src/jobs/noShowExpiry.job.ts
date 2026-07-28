import { Job } from 'bullmq';
import { logger } from '../lib/logger';

// Enqueued (delayed until reservation start + grace period) once a Booking model
// exists. When implemented, this must call releaseSpace() from capacity.service.ts
// so the released space follows the same atomically-guarded, Postgres-first path as
// every other capacity mutation (Rule #1) - never decrement counts directly from here.
export interface NoShowExpiryJobPayload {
  bookingId: string;
  facilityId: string;
}

export async function processNoShowExpiry(job: Job<NoShowExpiryJobPayload>): Promise<void> {
  logger.warn({ data: job.data }, 'no-show-expiry: no-op - Booking model does not exist yet');
}
