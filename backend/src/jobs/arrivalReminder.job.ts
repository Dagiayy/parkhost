import { Job } from 'bullmq';
import { logger } from '../lib/logger';
import { processArrivalReminder } from '../modules/bookings/bookings.service';

export interface ArrivalReminderJobPayload {
  bookingId: string;
}

export async function processArrivalReminderJob(job: Job<ArrivalReminderJobPayload>): Promise<void> {
  logger.info({ data: job.data }, 'Processing arrival-reminder job');
  await processArrivalReminder(job.data.bookingId);
}
