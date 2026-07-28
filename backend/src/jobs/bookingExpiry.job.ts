import { Job } from 'bullmq';
import { logger } from '../lib/logger';
import { processHoldExpiry, processNoShowExpiry } from '../modules/bookings/bookings.service';

export interface BookingExpiryJobPayload {
  bookingId: string;
  facilityId: string;
}

export async function processBookingExpiry(job: Job<BookingExpiryJobPayload>): Promise<void> {
  logger.info({ data: job.data }, 'Processing booking-expiry / no-show job');
  await processHoldExpiry(job.data.bookingId);
  await processNoShowExpiry(job.data.bookingId);
}
