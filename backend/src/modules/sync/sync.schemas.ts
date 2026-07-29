import { z } from 'zod';

export const offlineActionSchema = z.object({
  idempotencyKey: z.string().uuid(),
  clientTimestamp: z.coerce.date(),
  actionType: z.enum(['CHECK_IN', 'CHECK_OUT', 'WALK_IN', 'CASH_PAYMENT']),
  payload: z.record(z.any()),
});

export const batchSyncSchema = z.object({
  deviceId: z.string().optional(),
  actions: z.array(offlineActionSchema).min(1).max(50),
});

export type OfflineActionInput = z.infer<typeof offlineActionSchema>;
export type BatchSyncInput = z.infer<typeof batchSyncSchema>;
