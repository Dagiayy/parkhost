import { logger } from './logger';
import { captureMessage } from './errorTracking';
// Type-only: avoids a runtime circular import (capacity.service.ts imports this file).
import type { CapacityPool } from '../modules/capacity/capacity.service';

interface CapacityNegativeAlertParams {
  facilityId: string;
  pool: CapacityPool;
  current: number;
  delta: number;
  source: 'mutation' | 'reconciliation-sweep';
}

/**
 * "Capacity counter went negative" - the one alert CLAUDE.md's core principle depends
 * on. This should never happen: capacity.service.ts floors every write at 0, so if this
 * fires, something upstream double-released a space or wrote to ParkingSpot's occupied
 * columns outside that row-locked mutation path. Tagged alert=capacity-counter-negative;
 * see planlogging.md for the exact Sentry Issue Alert to configure on that tag once a
 * real Sentry project exists (this call already sends the event - only the *rule that
 * pages someone* needs to be created in the Sentry dashboard).
 */
export function alertCapacityCounterNegative(params: CapacityNegativeAlertParams): void {
  const wouldBeValue = params.current + params.delta;
  logger.error({ ...params, wouldBeValue }, 'capacity counter went negative');
  captureMessage('Capacity counter went negative', 'error', {
    // Explicit facility_id here, not just relying on ambient log context (setLogContext
    // in the caller) - this is the one alert that must never silently lose its facility
    // tag, since "filter by facility" is the whole point of it existing.
    tags: { alert: 'capacity-counter-negative', facility_id: params.facilityId, pool: params.pool, source: params.source },
    extra: { ...params, wouldBeValue },
  });
}
