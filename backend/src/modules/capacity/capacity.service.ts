import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { redis } from '../../lib/redis';
import { capacityKey } from '../../lib/cacheKeys';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { setLogContext } from '../../lib/logContext';
import { alertCapacityCounterNegative } from '../../lib/alerts';

// Architecture decision: Postgres is the source of truth for capacity, always.
// Every mutation takes a row lock (SELECT ... FOR UPDATE) inside a transaction and
// commits to Postgres first; Redis is written *after* as a mirror for fast reads,
// never the other way around. A cold or evicted Redis key just means the next read
// reconciles from Postgres - it can never mean an over-sold space, because nothing
// ever decides "is there capacity?" by asking Redis.
export type CapacityPool = 'reservable' | 'walkin';

const MIRROR_TTL_SECONDS = 60 * 60;

interface FacilityCapacityRow {
  id: string;
  reservableCapacity: number;
  walkInCapacity: number;
  reservedOccupied: number;
  walkInOccupied: number;
}

export interface CapacitySnapshot {
  reservableAvailable: number;
  walkinAvailable: number;
  occupied: number;
  source: 'cache' | 'postgres';
}

function toSnapshot(facility: FacilityCapacityRow, source: CapacitySnapshot['source']): CapacitySnapshot {
  return {
    reservableAvailable: facility.reservableCapacity - facility.reservedOccupied,
    walkinAvailable: facility.walkInCapacity - facility.walkInOccupied,
    occupied: facility.reservedOccupied + facility.walkInOccupied,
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
  const facility = await prisma.parkingSpot.findUnique({
    where: { id },
    select: { id: true, reservableCapacity: true, walkInCapacity: true, reservedOccupied: true, walkInOccupied: true },
  });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  return facility;
}

/** Forces the Redis mirror back in sync with Postgres - the nightly-reconciliation safety net. */
export async function reconcileCapacityCache(facilityId: string): Promise<CapacitySnapshot> {
  setLogContext({ facilityId });
  const facility = await getFacilityRowOrThrow(facilityId);
  await mirrorToRedis(facility);
  return toSnapshot(facility, 'postgres');
}

/** Fast-read path: serves from Redis when present, otherwise falls through to Postgres and repopulates the mirror. */
export async function getCapacitySnapshot(facilityId: string): Promise<CapacitySnapshot> {
  setLogContext({ facilityId });
  const [reservable, walkin, occupied] = await redis
    .mget(capacityKey(facilityId, 'reservable'), capacityKey(facilityId, 'walkin'), capacityKey(facilityId, 'occupied'))
    .catch(() => [null, null, null]);

  if (reservable !== null && walkin !== null && occupied !== null) {
    return {
      reservableAvailable: Number(reservable),
      walkinAvailable: Number(walkin),
      occupied: Number(occupied),
      source: 'cache',
    };
  }

  return reconcileCapacityCache(facilityId);
}

async function mutateCapacity(
  facilityId: string,
  pool: CapacityPool,
  delta: 1 | -1,
  actor: { id: string; role: Role } | null,
  action: 'capacity.reserve' | 'capacity.release',
  req: Request,
): Promise<CapacitySnapshot> {
  setLogContext({ facilityId });
  const updated = await prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<FacilityCapacityRow[]>`
      SELECT id, "reservableCapacity", "walkInCapacity", "reservedOccupied", "walkInOccupied"
      FROM "ParkingSpot"
      WHERE id = ${facilityId}
      FOR UPDATE
    `;
    const facility = rows[0];
    if (!facility) {
      throw new AppError('Facility not found', 404);
    }

    if (delta === 1) {
      const capacity = pool === 'reservable' ? facility.reservableCapacity : facility.walkInCapacity;
      const occupied = pool === 'reservable' ? facility.reservedOccupied : facility.walkInOccupied;
      if (occupied >= capacity) {
        throw new AppError(`No ${pool} capacity available`, 409);
      }
    }

    const field = pool === 'reservable' ? 'reservedOccupied' : 'walkInOccupied';
    const current = pool === 'reservable' ? facility.reservedOccupied : facility.walkInOccupied;
    // Floor at 0 rather than relying on an atomic decrement - a bug elsewhere that
    // double-releases the same space should never push a pool negative. Reaching this
    // branch at all means something upstream already double-released or otherwise
    // miscounted - that's the "capacity counter went negative" condition, and it should
    // never happen, so it's alerted immediately rather than only being visible as a
    // clamped-to-0 value with no trace of why.
    if (current + delta < 0) {
      alertCapacityCounterNegative({ facilityId, pool, current, delta, source: 'mutation' });
    }
    const next = Math.max(0, current + delta);

    return tx.parkingSpot.update({
      where: { id: facilityId },
      data: { [field]: next },
      select: { id: true, reservableCapacity: true, walkInCapacity: true, reservedOccupied: true, walkInOccupied: true },
    });
  });

  // Facility's owning company isn't fetched here - this path is dormant (no real
  // caller), not worth an extra join until something actually calls it. companyId will
  // need resolving (facility -> providerId -> User.companyId) when it is.
  await AuditLogger.record({
    actor,
    action,
    entityType: 'Facility',
    entityId: facilityId,
    afterState: { pool, delta },
    req,
  });
  await mirrorToRedis(updated);
  return toSnapshot(updated, 'postgres');
}

/** A confirmed reservation (or walk-in) claiming one unit of capacity - reduces reservable capacity immediately, per business rule #1. */
export function reserveCapacity(
  facilityId: string,
  pool: CapacityPool,
  actor: { id: string; role: Role } | null,
  req: Request,
): Promise<CapacitySnapshot> {
  return mutateCapacity(facilityId, pool, 1, actor, 'capacity.reserve', req);
}

/** Check-out, cancellation, or no-show expiry releasing one unit of capacity back to its pool. */
export function releaseCapacity(
  facilityId: string,
  pool: CapacityPool,
  actor: { id: string; role: Role } | null,
  req: Request,
): Promise<CapacitySnapshot> {
  return mutateCapacity(facilityId, pool, -1, actor, 'capacity.release', req);
}
