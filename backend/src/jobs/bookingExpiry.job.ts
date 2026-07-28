import { Job } from 'bullmq';
import { logger } from '../lib/logger';

// Enqueued (delayed until now + hold-timeout) at booking creation, once a Booking model
// exists. No-ops until then rather than throwing, so an accidental enqueue doesn't churn
// through retries and page someone for a job that has nothing to do yet.
export interface BookingExpiryJobPayload {
  bookingId: string;
  facilityId: string;
}

export async function processBookingExpiry(job: Job<BookingExpiryJobPayload>): Promise<void> {
  logger.warn({ data: job.data }, 'booking-expiry: no-op - Booking model does not exist yet');
}
