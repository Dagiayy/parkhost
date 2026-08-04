import { Request } from 'express';
import { Role, ParkingSessionStatus, ParkingSpaceStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { assertCompanyScope } from '../facilities/facilities.service';
import { CreateParkingSpaceInput, UpdateParkingSpaceInput } from './parking-spaces.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

function toNum(v: unknown): number {
  return v == null ? 0 : Number(v);
}

async function getFacilityScopedOrThrow(facilityId: string, actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, select: { id: true, companyId: true, providerId: true } });
  if (!facility) throw new AppError('Facility not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }
  return facility;
}

export async function createParkingSpace(facilityId: string, actor: Actor, input: CreateParkingSpaceInput, req?: Request) {
  await getFacilityScopedOrThrow(facilityId, actor);

  const existing = await prisma.parkingSpace.findUnique({ where: { facilityId_spaceNumber: { facilityId, spaceNumber: input.spaceNumber } } });
  if (existing) {
    throw new AppError(`Space number "${input.spaceNumber}" already exists at this facility`, 409);
  }

  const space = await prisma.parkingSpace.create({ data: { facilityId, ...input } });

  await AuditLogger.record({ actor, action: 'parking_space.create', entityType: 'ParkingSpace', entityId: space.id, afterState: input, req });

  return space;
}

export async function listParkingSpaces(facilityId: string, actor: Actor) {
  await getFacilityScopedOrThrow(facilityId, actor);
  return prisma.parkingSpace.findMany({ where: { facilityId }, orderBy: [{ floor: 'asc' }, { spaceNumber: 'asc' }] });
}

async function getSpaceOrThrow(spaceId: string, actor: Actor) {
  const space = await prisma.parkingSpace.findUnique({
    where: { id: spaceId },
    include: { facility: { select: { id: true, name: true, companyId: true, providerId: true } } },
  });
  if (!space) throw new AppError('Parking space not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(space.facility, actor);
  }
  return space;
}

export async function updateParkingSpace(spaceId: string, actor: Actor, input: UpdateParkingSpaceInput, req?: Request) {
  const space = await getSpaceOrThrow(spaceId, actor);

  const updated = await prisma.parkingSpace.update({ where: { id: spaceId }, data: input });

  await AuditLogger.record({
    actor,
    action: 'parking_space.update',
    entityType: 'ParkingSpace',
    entityId: spaceId,
    beforeState: { status: space.status, isActive: space.isActive },
    afterState: input,
    req,
  });

  return updated;
}

export async function deactivateParkingSpace(spaceId: string, actor: Actor, req?: Request) {
  await getSpaceOrThrow(spaceId, actor);
  const updated = await prisma.parkingSpace.update({ where: { id: spaceId }, data: { isActive: false, status: ParkingSpaceStatus.UNAVAILABLE } });
  await AuditLogger.record({ actor, action: 'parking_space.deactivate', entityType: 'ParkingSpace', entityId: spaceId, req });
  return updated;
}

/**
 * Individual-space detail - every figure here is computed from real ParkingSession/
 * Payment rows tied to this space via ParkingSession.spaceId, which is only ever set
 * when an attendant actually assigns a space at check-in (sessions.service.ts). A space
 * nobody has ever checked a vehicle into just returns zeros/nulls - never fabricated.
 * "Sensor/Camera Integration Status" is always NOT_CONNECTED: no camera/sensor hardware
 * exists anywhere in this platform (see CLAUDE.md's deferred-features list), so reporting
 * anything else would be lying about a live feed that doesn't exist.
 */
export async function getParkingSpaceDetail(spaceId: string, actor: Actor) {
  const space = await getSpaceOrThrow(spaceId, actor);

  const [currentSession, closedSessions, upcomingBooking] = await Promise.all([
    prisma.parkingSession.findFirst({
      where: { spaceId, status: ParkingSessionStatus.ACTIVE },
      include: {
        vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
        attendant: { select: { id: true, name: true } },
        booking: { select: { id: true, bookingNumber: true, endTime: true, driver: { select: { id: true, name: true, phone: true } } } },
      },
    }),
    prisma.parkingSession.findMany({
      where: { spaceId, status: ParkingSessionStatus.CLOSED, exitTime: { not: null } },
      select: { entryTime: true, exitTime: true, payments: { where: { status: 'SUCCESSFUL' }, select: { amount: true } } },
    }),
    // "Upcoming reservation for this specific space" is honestly N/A in this system -
    // bookings reserve facility-level capacity, not a pre-assigned bay (spaces are only
    // ever assigned at check-in time). Returning null here rather than fabricating one.
    Promise.resolve(null),
  ]);

  const totalOccupiedMinutes = closedSessions.reduce((sum, s) => {
    if (!s.exitTime) return sum;
    return sum + (s.exitTime.getTime() - s.entryTime.getTime()) / 60000;
  }, 0);
  const revenueTotal = closedSessions.reduce((sum, s) => sum + s.payments.reduce((pSum, p) => pSum + toNum(p.amount), 0), 0);
  const avgDurationMinutes = closedSessions.length > 0 ? Math.round(totalOccupiedMinutes / closedSessions.length) : 0;

  return {
    space,
    currentOccupant: currentSession
      ? {
          plateNumber: currentSession.plateNumber,
          vehicleType: currentSession.vehicle?.vehicleType ?? null,
          checkedInAt: currentSession.entryTime,
          expectedDeparture: currentSession.booking?.endTime ?? null,
          attendant: currentSession.attendant,
          bookingNumber: currentSession.booking?.bookingNumber ?? null,
        }
      : null,
    upcomingReservation: upcomingBooking,
    sensorIntegration: { status: 'NOT_CONNECTED' as const, note: 'No camera/sensor hardware is integrated with this platform.' },
    analytics: {
      totalSessions: closedSessions.length,
      totalOccupiedMinutes: Math.round(totalOccupiedMinutes),
      avgDurationMinutes,
      revenueTotal,
    },
  };
}
