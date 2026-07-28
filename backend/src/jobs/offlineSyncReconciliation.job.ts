import { Job } from 'bullmq';
import { logger } from '../lib/logger';

// Applies a batch of offline-queued writes (Driver/Attendant apps) once they exist,
// deduping on idempotencyKey so a retried sync can never create a duplicate booking or
// check-in (Rule #8). No offline-write model or sync-batch format exists yet.
export interface OfflineSyncReconciliationJobPayload {
  idempotencyKey: string;
  deviceId: string;
}

export async function processOfflineSyncReconciliation(
  job: Job<OfflineSyncReconciliationJobPayload>,
): Promise<void> {
  logger.warn({ data: job.data }, 'offline-sync-reconciliation: no-op - no offline write model exists yet');
}
