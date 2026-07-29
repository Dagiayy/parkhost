import { Job } from 'bullmq';
import { logger } from '../lib/logger';
import { processHoldExpiryReminder } from '../modules/bookings/bookings.service';

export interface HoldExpiryReminderJobPayload {
  bookingId: string;
}

export async function processHoldExpiryReminderJob(job: Job<HoldExpiryReminderJobPayload>): Promise<void> {
  logger.info({ data: job.data }, 'Processing hold-expiry-reminder job');
  await processHoldExpiryReminder(job.data.bookingId);
}
