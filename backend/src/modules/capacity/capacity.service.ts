import { Request } from 'express';
import { FacilityStatus, OperationalStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { redis } from '../../lib/redis';
import { capacityKey } from '../../lib/cacheKeys';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { setLogContext } from '../../lib/logContext';
import { alertCapacityCounterNegative } from '../../lib/alerts';
import { NotificationService } from '../notifications/notifications.service';

export class CapacityExhaustedError extends AppError {
  constructor(message = 'Capacity exhausted for requested space pool') {
    super(message, 409);
    this.name = 'CapacityExhaustedError';
  }
}

export class FacilityNotFoundError extends AppError {
  constructor(message = 'Facility not found') {
    super(message, 404);
    this.name = 'FacilityNotFoundError';
  }
}

// The pool a mutation acts on - distinct from cacheKeys.ts's 3-value CapacityPool (which
// also has 'occupied' for the aggregate mirror key). lib/alerts.ts imports this one.
export type CapacityPool = 'reservable' | 'walkin';

const MIRROR_TTL_SECONDS = 60 * 60;

interface FacilityCapacityRow {
  id: string;
  name: string;
  companyId: string | null;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  reservableOccupied: number;
  walkinOccupied: number;
}

const NEARLY_FULL_THRESHOLD = 0.9;

export interface CapacitySnapshot {
  reservableAvailable: number;
  walkinAvailable: number;
  occupied: number;
  source: 'cache' | 'postgres';
}

function toSnapshot(facility: FacilityCapacityRow, source: CapacitySnapshot['source']): CapacitySnapshot {
  return {
    reservableAvailable: facility.reservableCapacity - facility.reservableOccupied,
    walkinAvailable: facility.walkinCapacity - facility.walkinOccupied,
    occupied: facility.reservableOccupied + facility.walkinOccupied,
    source,
  };
}

async function mirrorToRedis(facility: FacilityCapacityRow): Promise<void> {
  const snapshot = toSnapshot(facility, 'postgres');
  const pipeline = redis.pipeline();
  pipeline.set(capacityKey(facility.id, 'reservable'), snapshot.reservableAvailable, 'EX', MIRROR_TTL_SECONDS);
  pipeline.set(capacityKey(facility.id, 'walkin'), snapshot.walkinAvailable, 'EX', MIRROR_TTL_SECONDS);
  pipeline.set(capacityKey(facility.id, 'occupied'), snapshot.occupied, 'EX', MIRROR_TTL_SECONDS);
  await pipeline.exec();
}

async function getFacilityRowOrThrow(id: string): Promise<FacilityCapacityRow> {
  const facility = await prisma.facility.findUnique({
    where: { id },
    select: { id: true, name: true, companyId: true, totalCapacity: true, reservableCapacity: true, walkinCapacity: true, reservableOccupied: true, walkinOccupied: true },
  });
  if (!facility) {
    throw new FacilityNotFoundError(`Facility with ID ${id} not found`);
  }
  return facility;
}

/**
 * "Facility nearly-full/full" (Phase 9) - fired only on the tick that *crosses* a
 * threshold (before < threshold <= after), not on every reserve while already above it,
 * so a busy facility doesn't spam its managers on every single occupancy tick. Reaches
 * COMPANY_ADMINs only, same reasoning as bookings.service.ts's "new reservation" notice -
 * there's no facility-to-attendant assignment model to target a narrower audience.
 */
async function notifyIfCrossingCapacityThreshold(facility: FacilityCapacityRow, beforeOccupied: number): Promise<void> {
  if (facility.totalCapacity <= 0) return;
  const afterOccupied = facility.reservableOccupied + facility.walkinOccupied;
  const beforeRatio = beforeOccupied / facility.totalCapacity;
  const afterRatio = afterOccupied / facility.totalCapacity;

  let type: 'FACILITY_NEARLY_FULL' | 'FACILITY_FULL' | null = null;
  if (afterRatio >= 1 && beforeRatio < 1) {
    type = 'FACILITY_FULL';
  } else if (afterRatio >= NEARLY_FULL_THRESHOLD && beforeRatio < NEARLY_FULL_THRESHOLD) {
    type = 'FACILITY_NEARLY_FULL';
  }
  if (!type) return;

  const admins = await prisma.user.findMany({ where: { companyId: facility.companyId, role: Role.COMPANY_ADMIN }, select: { id: true } });
  for (const admin of admins) {
    await NotificationService.sendSafe({
      userId: admin.id,
      type,
      title: type === 'FACILITY_FULL' ? `${facility.name} is now full` : `${facility.name} is nearly full`,
      body: `${facility.name} is at ${afterOccupied}/${facility.totalCapacity} capacity.`,
      payload: { facilityId: facility.id, occupied: afterOccupied, totalCapacity: facility.totalCapacity },
    });
  }
}

/** Forces the Redis mirror back in sync with Postgres - the nightly-reconciliation safety net. */
export async function reconcileCapacityCache(facilityId: string): Promise<CapacitySnapshot> {
  setLogContext({ facilityId });
  const facility = await getFacilityRowOrThrow(facilityId);
  await mirrorToRedis(facility);
  return toSnapshot(facility, 'postgres');
}

// One literal query per (pool, direction) - no identifier interpolation into SQL, even
// though the two inputs above are internally-typed enums, not user input.
async function applyMutation(facilityId: string, pool: CapacityPool, delta: 1 | -1): Promise<number> {
  if (pool === 'reservable' && delta === 1) {
    return prisma.$executeRaw`
      UPDATE "Facility"
      SET "reservableOccupied" = "reservableOccupied" + 1, "updatedAt" = NOW()
      WHERE "id" = ${facilityId}
        AND "reservableOccupied" < "reservableCapacity"
        AND "status" = 'APPROVED'::"FacilityStatus"
        AND "operationalStatus" = 'ACTIVE'::"OperationalStatus"
    `;
  }
  if (pool === 'reservable' && delta === -1) {
    return prisma.$executeRaw`
      UPDATE "Facility"
      SET "reservableOccupied" = GREATEST("reservableOccupied" - 1, 0), "updatedAt" = NOW()
      WHERE "id" = ${facilityId} AND "reservableOccupied" > 0
    `;
  }
  if (pool === 'walkin' && delta === 1) {
    return prisma.$executeRaw`
      UPDATE "Facility"
      SET "walkinOccupied" = "walkinOccupied" + 1, "updatedAt" = NOW()
      WHERE "id" = ${facilityId}
        AND "walkinOccupied" < "walkinCapacity"
        AND "status" = 'APPROVED'::"FacilityStatus"
        AND "operationalStatus" = 'ACTIVE'::"OperationalStatus"
    `;
  }
  return prisma.$executeRaw`
    UPDATE "Facility"
    SET "walkinOccupied" = GREATEST("walkinOccupied" - 1, 0), "updatedAt" = NOW()
    WHERE "id" = ${facilityId} AND "walkinOccupied" > 0
  `;
}

/**
 * Each branch above is a single row-level atomic UPDATE whose WHERE clause is the
 * compare-and-swap guard (no separate SELECT ... FOR UPDATE transaction needed), so a
 * race between two concurrent callers can never over-commit a pool. Every write commits
 * to Postgres first, mirrors to Redis after, and audit-logs unconditionally - the same
 * contract capacity.reserve/release has always had (Rule #1: a confirmed reservation
 * reduces capacity immediately).
 */
async function mutateCapacity(
  facilityId: string,
  pool: CapacityPool,
  delta: 1 | -1,
  actor: { id: string; role: Role } | null,
  req: Request | undefined,
): Promise<void> {
  setLogContext({ facilityId });
  const affected = await applyMutation(facilityId, pool, delta);

  if (Number(affected) === 0) {
    await getFacilityRowOrThrow(facilityId); // throws FacilityNotFoundError if the facility itself is missing
    if (delta === 1) {
      throw new CapacityExhaustedError(`No ${pool} capacity available or facility is currently inactive/closed`);
    }
    // Release matched zero rows on an existing facility only because the pool was
    // already at 0 - a double-release or a bug upstream that double-counted an
    // exit/cancellation. This must never happen per CLAUDE.md's core principle, so it's
    // alerted immediately rather than silently no-op'd.
    alertCapacityCounterNegative({ facilityId, pool, current: 0, delta, source: 'mutation' });
    return;
  }

  const updated = await getFacilityRowOrThrow(facilityId);
  await AuditLogger.record({
    actor,
    action: delta === 1 ? 'capacity.reserve' : 'capacity.release',
    entityType: 'Facility',
    entityId: facilityId,
    afterState: { pool, delta },
    req,
  });
  await mirrorToRedis(updated);

  if (delta === 1) {
    const beforeOccupied = updated.reservableOccupied + updated.walkinOccupied - 1;
    await notifyIfCrossingCapacityThreshold(updated, beforeOccupied);
  }
}

/** A confirmed reservation claiming one unit of reservable capacity - reduces reservable capacity immediately, per business rule #1. */
export function reserveSpace(
  facilityId: string,
  actor: { id: string; role: Role } | null = null,
  req?: Request,
): Promise<void> {
  return mutateCapacity(facilityId, 'reservable', 1, actor, req);
}

/** Check-out, cancellation, or no-show expiry releasing one unit of reservable capacity back to its pool. */
export function releaseSpace(
  facilityId: string,
  actor: { id: string; role: Role } | null = null,
  req?: Request,
): Promise<void> {
  return mutateCapacity(facilityId, 'reservable', -1, actor, req);
}

/** A walk-in claiming one unit of walk-in capacity - never draws from the reservable pool (Rule #2). */
export function occupyWalkin(
  facilityId: string,
  actor: { id: string; role: Role } | null = null,
  req?: Request,
): Promise<void> {
  return mutateCapacity(facilityId, 'walkin', 1, actor, req);
}

/** A walk-in vehicle exiting, releasing one unit of walk-in capacity. */
export function releaseWalkin(
  facilityId: string,
  actor: { id: string; role: Role } | null = null,
  req?: Request,
): Promise<void> {
  return mutateCapacity(facilityId, 'walkin', -1, actor, req);
}

/**
 * Always reads the full facility row fresh from Postgres (a single indexed PK lookup) -
 * status/operationalStatus/capacity limits aren't mirrored to Redis (only the fast-moving
 * occupied/available counters are, via mutateCapacity/reconcileCapacityCache), so there's
 * no benefit to a cache round-trip here today. The mirror still exists and stays correct
 * for whenever a lean, high-QPS "is there space" endpoint needs it.
 */
export async function getFacilityCapacity(facilityId: string) {
  const facility = await prisma.facility.findUnique({
    where: { id: facilityId },
    select: {
      id: true,
      name: true,
      totalCapacity: true,
      reservableCapacity: true,
      walkinCapacity: true,
      reservableOccupied: true,
      walkinOccupied: true,
      status: true,
      operationalStatus: true,
    },
  });

  if (!facility) {
    throw new FacilityNotFoundError(`Facility with ID ${facilityId} not found`);
  }

  return {
    facilityId: facility.id,
    name: facility.name,
    totalCapacity: facility.totalCapacity,
    reservableCapacity: facility.reservableCapacity,
    walkinCapacity: facility.walkinCapacity,
    reservableOccupied: facility.reservableOccupied,
    walkinOccupied: facility.walkinOccupied,
    reservableAvailable: Math.max(0, facility.reservableCapacity - facility.reservableOccupied),
    walkinAvailable: Math.max(0, facility.walkinCapacity - facility.walkinOccupied),
    status: facility.status as FacilityStatus,
    operationalStatus: facility.operationalStatus as OperationalStatus,
  };
}
