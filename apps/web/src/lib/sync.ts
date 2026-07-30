import { apiFetch } from './api';

export type OfflineActionType = 'CHECK_IN' | 'CHECK_OUT' | 'WALK_IN' | 'CASH_PAYMENT';

export interface OfflineAction {
  idempotencyKey: string;
  actionType: OfflineActionType;
  facilityId: string;
  clientTimestamp: string;
  payload: Record<string, unknown>;
}

export interface SyncActionResult {
  idempotencyKey: string;
  status: 'SUCCESS' | 'DUPLICATE' | 'FAILED' | 'CONFLICT';
  message?: string;
  data?: Record<string, unknown>;
}

export interface OfflineCache {
  facilityId: string;
  downloadedAt: string;
  bookings: Array<{
    id: string;
    verificationCode: string;
    plateNumber: string;
    scheduledArrival: string;
    scheduledDeparture: string;
    status: string;
  }>;
}

export function batchOfflineSync(actions: OfflineAction[]) {
  return apiFetch<{ results: SyncActionResult[]; processedCount: number }>('/attendant/sync', {
    method: 'POST',
    body: JSON.stringify({ actions }),
  });
}

export function getOfflineCache(facilityId: string) {
  return apiFetch<OfflineCache>(`/attendant/facilities/${facilityId}/offline-cache`);
}
