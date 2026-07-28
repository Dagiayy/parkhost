import { Job } from 'bullmq';
import { logger } from '../lib/logger';

// Computes per-facility commission/settlement totals over a period once Booking and
// Payment models exist (§8 Admin Dashboard MVP: "commission and settlement reports").
export interface SettlementCalculationJobPayload {
  facilityId: string;
  periodStart: string;
  periodEnd: string;
}

export async function processSettlementCalculation(job: Job<SettlementCalculationJobPayload>): Promise<void> {
  logger.warn({ data: job.data }, 'settlement-calculation: no-op - Booking/Payment models do not exist yet');
}
