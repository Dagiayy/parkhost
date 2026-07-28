import { Job } from 'bullmq';
import { FacilityStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';
import { runWithLogContext } from '../lib/logContext';
import { alertCapacityCounterNegative } from '../lib/alerts';
import { reconcileCapacityCache } from '../modules/capacity/capacity.service';

// Repeatable (see lib/queue/scheduler.ts) - forces every approved facility's Redis
// capacity mirror back in sync with Postgres, the source of truth. This is the safety
// net behind lib/redis.ts's contract ("a cold Redis should degrade to slower, never
// wrong"), not the thing that makes capacity correct in the first place - that's
// capacity.service.ts's atomically-guarded UPDATE on every mutation.
export async function processCapacityReconciliation(_job: Job): Promise<void> {
  const facilities = await prisma.facility.findMany({
    where: { status: FacilityStatus.APPROVED },
    select: { id: true, reservableOccupied: true, walkinOccupied: true },
  });

  // Second line of defense for "capacity counter went negative" (capacity.service.ts's
  // mutateCapacity is the first): catches a negative value from any write path that
  // bypassed the guarded mutation entirely - a raw SQL fix, a future bug in code that
  // doesn't go through capacity.service.ts. This is the sweep the alert exists so you
  // never have to find this in, instead of "a monthly report."
  for (const facility of facilities) {
    if (facility.reservableOccupied < 0) {
      alertCapacityCounterNegative({
        facilityId: facility.id,
        pool: 'reservable',
        current: facility.reservableOccupied,
        delta: 0,
        source: 'reconciliation-sweep',
      });
    }
    if (facility.walkinOccupied < 0) {
      alertCapacityCounterNegative({
        facilityId: facility.id,
        pool: 'walkin',
        current: facility.walkinOccupied,
        delta: 0,
        source: 'reconciliation-sweep',
      });
    }
  }

  const results = await Promise.allSettled(
    facilities.map((f) => runWithLogContext({ facilityId: f.id }, () => reconcileCapacityCache(f.id))),
  );
  const failed = results.filter((r) => r.status === 'rejected').length;

  if (failed > 0) {
    logger.warn({ failed, total: facilities.length }, 'capacity-reconciliation: some facilities failed to reconcile');
  } else {
    logger.info({ total: facilities.length }, 'capacity-reconciliation: reconciled all facilities');
  }
}
