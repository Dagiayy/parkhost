import { Job } from 'bullmq';
import { logger } from '../lib/logger';
import { processNoShowExpiry as processNoShowExpiryService } from '../modules/bookings/bookings.service';

export interface NoShowExpiryJobPayload {
  bookingId: string;
  facilityId: string;
}

export async function processNoShowExpiry(job: Job<NoShowExpiryJobPayload>): Promise<void> {
  logger.info({ data: job.data }, 'Processing no-show expiry job');
  await processNoShowExpiryService(job.data.bookingId);
}
