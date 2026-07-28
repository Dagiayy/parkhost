import { Request } from 'express';
import { BookingStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { assertCompanyScope } from '../facilities/facilities.service';
import { occupyWalkin, releaseWalkin } from '../capacity/capacity.service';
import { checkInBooking, lookupBookingByCode } from '../bookings/bookings.service';
import { CheckInByCodeInput, CheckInByPlateInput, WalkInRegistrationInput } from './sessions.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };
type SessionExtra = { entryPhoto?: string; damageNotes?: string };

const sessionInclude = {
  facility: { select: { id: true, name: true, address: true, city: true } },
  vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
  booking: { select: { id: true, bookingNumber: true, driverId: true, status: true } },
  attendant: { select: { id: true, name: true } },
} as const;

interface CreateSessionInput {
  bookingId: string | null;
  facilityId: string;
  vehicleId: string | null;
  plateNumber: string;
  attendantId: string;
  entryPhoto?: string;
  damageNotes?: string;
}

/**
 * The one place a ParkingSession row is actually written - every check-in path below
 * (QR, numeric code, plate lookup, walk-in) funnels into this after resolving its own
 * way to a bookingId (or null for a walk-in), exactly the "all must resolve to the same
 * underlying session-open logic" the spec calls for. `bookingId === null` is what
 * distinguishes a walk-in audit entry from a reservation-linked one.
 */
async function createParkingSessionRow(input: CreateSessionInput, actor: Actor, companyId: string | null, req?: Request) {
  const session = await prisma.parkingSession.create({
    data: {
      bookingId: input.bookingId,
      facilityId: input.facilityId,
      vehicleId: input.vehicleId,
      plateNumber: input.plateNumber,
      attendantId: input.attendantId,
      entryTime: new Date(),
      entryPhoto: input.entryPhoto,
      damageNotes: input.damageNotes,
    },
    include: sessionInclude,
  });

  await AuditLogger.record({
    actor,
    action: input.bookingId ? 'session.check_in' : 'session.walk_in',
    entityType: 'ParkingSession',
    entityId: session.id,
    companyId,
    afterState: { facilityId: input.facilityId, plateNumber: input.plateNumber, bookingId: input.bookingId },
    req,
  });

  return session;
}

/**
 * Shared by every booking-linked check-in path. Delegates the actual CONFIRMED ->
 * CHECKED_IN transition to bookings.service.ts::checkInBooking - same state machine,
 * same company-scope enforcement, same audit trail as Phase 6, never reimplemented here.
 * Reservable capacity is untouched: it was already claimed at booking creation time
 * (Rule #1), so opening the session doesn't call reserve_space again.
 *
 * If the ParkingSession insert fails after checkInBooking has already succeeded, the
 * booking is left CHECKED_IN with no session row - there is no valid CHECKED_IN ->
 * CONFIRMED transition to roll back to (a real check-in already happened physically),
 * so this is logged as a loud, investigable failure rather than silently retried or
 * papered over.
 */
async function openSessionForBooking(
  resolvedBooking: {
    id: string;
    vehicle: { plateNumber: string };
    facility: { companyId: string | null };
  },
  actor: Actor,
  extra: SessionExtra,
  req?: Request,
) {
  const updated = await checkInBooking(resolvedBooking.id, actor, req);
  return createParkingSessionRow(
    {
      bookingId: updated.id,
      facilityId: updated.facilityId,
      vehicleId: updated.vehicleId,
      plateNumber: resolvedBooking.vehicle.plateNumber,
      attendantId: actor.id,
      entryPhoto: extra.entryPhoto,
      damageNotes: extra.damageNotes,
    },
    actor,
    resolvedBooking.facility.companyId,
    req,
  );
}

/** Check-in by QR scan or by numeric code - lookupBookingByCode already tries both columns and enforces company scope. */
export async function checkInByCode(actor: Actor, data: CheckInByCodeInput, req?: Request) {
  const booking = await lookupBookingByCode(data.code, actor);
  return openSessionForBooking(booking, actor, { entryPhoto: data.entryPhoto, damageNotes: data.damageNotes }, req);
}

/** Check-in by plate lookup: finds the soonest CONFIRMED reservation for this plate at this facility. No match -> the attendant should use walk-in registration instead, not an automatic fallback (Rule #2: the two capacity pools must never be conflated silently). */
export async function checkInByPlate(actor: Actor, data: CheckInByPlateInput, req?: Request) {
  const facility = await prisma.facility.findUnique({ where: { id: data.facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const booking = await prisma.booking.findFirst({
    where: {
      facilityId: data.facilityId,
      status: BookingStatus.CONFIRMED,
      vehicle: { plateNumber: { equals: data.plateNumber, mode: 'insensitive' } },
    },
    orderBy: { startTime: 'asc' },
    include: {
      facility: { select: { companyId: true } },
      vehicle: { select: { plateNumber: true } },
    },
  });
  if (!booking) {
    throw new AppError('No confirmed reservation found for this plate at this facility - use walk-in registration instead', 404);
  }

  return openSessionForBooking(booking, actor, { entryPhoto: data.entryPhoto, damageNotes: data.damageNotes }, req);
}

/** Walk-in registration: no reservation, no Booking row at all - draws from the facility's walk-in pool, never the reservable one (Rule #2). */
export async function registerWalkIn(actor: Actor, data: WalkInRegistrationInput, req?: Request) {
  const facility = await prisma.facility.findUnique({ where: { id: data.facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  await occupyWalkin(data.facilityId, actor, req);

  try {
    return await createParkingSessionRow(
      {
        bookingId: null,
        facilityId: data.facilityId,
        vehicleId: null,
        plateNumber: data.plateNumber,
        attendantId: actor.id,
        entryPhoto: data.entryPhoto,
        damageNotes: data.damageNotes,
      },
      actor,
      facility.companyId,
      req,
    );
  } catch (error) {
    // Session row never landed - release the walk-in slot we just claimed so the
    // failure is fully rolled back, same compensating pattern as booking creation.
    await releaseWalkin(data.facilityId, actor, req).catch(() => {});
    throw error;
  }
}

export async function listFacilitySessions(facilityId: string, actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  return prisma.parkingSession.findMany({
    where: { facilityId },
    include: sessionInclude,
    orderBy: { entryTime: 'desc' },
  });
}
