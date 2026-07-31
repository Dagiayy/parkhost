import { apiFetch } from './api';

export type OfflineActionType = 'CHECK_IN' | 'CHECK_OUT' | 'WALK_IN' | 'CASH_PAYMENT';

// payload shape depends on actionType - matches whichever real endpoint executeOfflineAction
// dispatches to (sessions.service.ts / payments.service.ts): CHECK_IN needs either
// {code, facilityId} or {plateNumber, facilityId}; CHECK_OUT needs {sessionId,
// paymentMethod?}; WALK_IN needs {facilityId, plateNumber}; CASH_PAYMENT needs
// {bookingId|sessionId, amount}.
export interface OfflineAction {
  idempotencyKey: string;
  actionType: OfflineActionType;
  clientTimestamp: string;
  payload: Record<string, unknown>;
}

export type SyncActionStatus = 'PROCESSED' | 'IDEMPOTENT_REPLAY' | 'CONFLICT';

export interface SyncActionResult {
  idempotencyKey: string;
  actionType: OfflineActionType;
  success: boolean;
  status: SyncActionStatus;
  conflictReason?: string;
  data?: Record<string, unknown>;
}

export interface BatchSyncResult {
  syncedCount: number;
  total: number;
  results: SyncActionResult[];
}

export interface OfflineCache {
  facilityId: string;
  syncedAt: string;
  confirmedBookings: Array<{
    id: string;
    bookingNumber: string;
    numericCode?: string | null;
    qrCode?: string | null;
    startTime: string;
    endTime: string;
    vehicle: { plateNumber: string };
  }>;
}

export function batchOfflineSync(actions: OfflineAction[], deviceId?: string) {
  return apiFetch<BatchSyncResult>('/attendant/sync', {
    method: 'POST',
    body: JSON.stringify({ actions, deviceId }),
  });
}

export function getOfflineCache(facilityId: string) {
  return apiFetch<OfflineCache>(`/attendant/facilities/${facilityId}/offline-cache`);
}
