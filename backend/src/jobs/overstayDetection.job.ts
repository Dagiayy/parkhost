import { Job } from 'bullmq';
import { logger } from '../lib/logger';

// Meant to run as a repeatable sweep (see lib/queue/scheduler.ts) once a ParkingSession
// model exists, scanning for sessions past their expected checkout and alerting *before*
// the space is needed for the next reservation (Rule #7). Not yet registered as a
// repeatable job - see scheduler.ts for why.
export async function processOverstayDetection(_job: Job): Promise<void> {
  logger.warn('overstay-detection: no-op - ParkingSession model does not exist yet');
}
