import { Job } from 'bullmq';
import { logger } from '../lib/logger';
import { aggregateDailyFacilityStats } from '../modules/reports/reports.service';

export interface DailyStatsAggregationJobPayload {
  /** ISO date string to aggregate - defaults to yesterday when omitted (the nightly schedule never passes one). */
  date?: string;
}

export async function processDailyStatsAggregation(job: Job<DailyStatsAggregationJobPayload>): Promise<void> {
  const targetDate = job.data.date ? new Date(job.data.date) : new Date(Date.now() - 24 * 60 * 60 * 1000);
  logger.info({ targetDate: targetDate.toISOString() }, 'Processing daily-stats-aggregation job');
  const result = await aggregateDailyFacilityStats(targetDate);
  logger.info(result, 'daily-stats-aggregation job finished');
}
