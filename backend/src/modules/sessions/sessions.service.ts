import { Request } from 'express';
import { BookingStatus, ParkingSessionStatus, ParkingSpaceStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { assertCompanyScope } from '../facilities/facilities.service';
import { occupyWalkin, releaseWalkin } from '../capacity/capacity.service';
import { checkInBooking, checkOutBooking, lookupBookingByCode } from '../bookings/bookings.service';
import { getFacilityPriceQuote } from '../pricing/pricing.service';
import { processPayment } from '../payments/payments.service';
import { CheckInByCodeInput, CheckInByPlateInput, CheckInByPhoneInput, CheckOutSessionInput, WalkInRegistrationInput } from './sessions.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };
type SessionExtra = { entryPhoto?: string; damageNotes?: string; spaceId?: string };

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
  spaceId?: string;
  /** Set only when this session was opened via the offline sync batch endpoint. */
  deviceId?: string;
}

/** Validates an optionally-supplied spaceId belongs to this facility and is actually free before handing it out - never trusts the client's word that a space is available. */
async function assertSpaceAvailable(spaceId: string, facilityId: string): Promise<void> {
  const space = await prisma.parkingSpace.findUnique({ where: { id: spaceId } });
  if (!space || space.facilityId !== facilityId) {
    throw new AppError('Parking space not found at this facility', 404);
  }
  if (!space.isActive) {
    throw new AppError('This parking space is not active', 409);
  }
  if (space.status !== ParkingSpaceStatus.AVAILABLE) {
    throw new AppError(`This parking space is currently ${space.status.toLowerCase()}`, 409);
  }
}

/**
 * The one place a ParkingSession row is actually written - every check-in path below
 * (QR, numeric code, plate lookup, walk-in) funnels into this after resolving its own
 * way to a bookingId (or null for a walk-in), exactly the "all must resolve to the same
 * underlying session-open logic" the spec calls for. `bookingId === null` is what
 * distinguishes a walk-in audit entry from a reservation-linked one.
 */
async function createParkingSessionRow(input: CreateSessionInput, actor: Actor, companyId: string | null, req?: Request) {
  if (input.spaceId) {
    await assertSpaceAvailable(input.spaceId, input.facilityId);
  }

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
      spaceId: input.spaceId,
      deviceId: input.deviceId,
      syncedAt: input.deviceId ? new Date() : undefined,
    },
    include: sessionInclude,
  });

  if (input.spaceId) {
    await prisma.parkingSpace.update({ where: { id: input.spaceId }, data: { status: ParkingSpaceStatus.OCCUPIED } });
  }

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
  deviceId?: string,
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
      spaceId: extra.spaceId,
      deviceId,
    },
    actor,
    resolvedBooking.facility.companyId,
    req,
  );
}

/**
 * Check-in by QR scan or by numeric code - lookupBookingByCode already tries both
 * columns and enforces company scope. facilityId is required and checked explicitly: a
 * code that resolves to a real, otherwise-valid booking at a *different* facility (even
 * one in the same company) must never be accepted just because the attendant's device
 * happened to submit it - the whole point of this check is "this code is for THIS facility."
 */
export async function checkInByCode(actor: Actor, data: CheckInByCodeInput, req?: Request, deviceId?: string) {
  const booking = await lookupBookingByCode(data.code, actor);
  if (booking.facilityId !== data.facilityId) {
    throw new AppError('This code is not valid for this facility', 404);
  }
  return openSessionForBooking(booking, actor, { entryPhoto: data.entryPhoto, damageNotes: data.damageNotes, spaceId: data.spaceId }, req, deviceId);
}

/** Check-in by plate lookup: finds the soonest CONFIRMED reservation for this plate at this facility. No match -> the attendant should use walk-in registration instead, not an automatic fallback (Rule #2: the two capacity pools must never be conflated silently). */
export async function checkInByPlate(actor: Actor, data: CheckInByPlateInput, req?: Request, deviceId?: string) {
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

  return openSessionForBooking(booking, actor, { entryPhoto: data.entryPhoto, damageNotes: data.damageNotes, spaceId: data.spaceId }, req, deviceId);
}

/** Check-in by phone lookup: finds the soonest CONFIRMED reservation for this driver's phone at this facility. Same "no match -> walk-in instead" contract as plate lookup. */
export async function checkInByPhone(actor: Actor, data: CheckInByPhoneInput, req?: Request, deviceId?: string) {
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
      driver: { phone: { equals: data.phone } },
    },
    orderBy: { startTime: 'asc' },
    include: {
      facility: { select: { companyId: true } },
      vehicle: { select: { plateNumber: true } },
    },
  });
  if (!booking) {
    throw new AppError('No confirmed reservation found for this phone number at this facility - use walk-in registration instead', 404);
  }

  return openSessionForBooking(booking, actor, { entryPhoto: data.entryPhoto, damageNotes: data.damageNotes, spaceId: data.spaceId }, req, deviceId);
}

/** Walk-in registration: no reservation, no Booking row at all - draws from the facility's walk-in pool, never the reservable one (Rule #2). */
export async function registerWalkIn(actor: Actor, data: WalkInRegistrationInput, req?: Request, deviceId?: string) {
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
        spaceId: data.spaceId,
        deviceId,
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

/**
 * Check-out: calculates duration/overstay via the Phase 5 pricing service, confirms
 * payment through payments.service.ts::processPayment (Phase 8's real ledger - every
 * charge attempt persists a Payment row, gateway or cash), closes the session, releases
 * capacity, and (for a reservation) transitions the booking to COMPLETED.
 *
 * Booking-linked sessions delegate the whole booking-side of this to
 * bookings.service.ts::checkOutBooking (state machine, overstay pricing/payment, and
 * releaseSpace all live there, unchanged) - this function only closes the ParkingSession
 * row afterward. A walk-in has no Booking to delegate to, so it prices its *entire* stay
 * through the same getFacilityPriceQuote() Phase 5 built specifically so "booking,
 * walk-in, and overstay calculations will all call it," charges that amount via the same
 * processPayment used everywhere else, and releases walk-in (not reservable) capacity.
 */
export async function checkOutSession(sessionId: string, actor: Actor, data: CheckOutSessionInput, req?: Request, deviceId?: string) {
  const session = await prisma.parkingSession.findUnique({
    where: { id: sessionId },
    include: { facility: { select: { id: true, companyId: true, providerId: true } } },
  });
  if (!session) {
    throw new AppError('Session not found', 404);
  }
  if (session.status !== ParkingSessionStatus.ACTIVE) {
    throw new AppError(`This session is already ${session.status}`, 409);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(session.facility, actor);
  }

  let durationMinutes: number;
  let charge: number;

  if (session.bookingId) {
    const result = await checkOutBooking(session.bookingId, actor, data.paymentMethod, req, deviceId);
    durationMinutes = Math.round((Date.now() - session.entryTime.getTime()) / 60000);
    charge = result.overstayCharge;
  } else {
    const now = new Date();
    const quote = await getFacilityPriceQuote(session.facilityId, session.entryTime, now);
    if (quote.subtotal > 0) {
      if (!data.paymentMethod) {
        throw new AppError('paymentMethod is required to check out - there is an outstanding charge', 400);
      }
      const payment = await processPayment(
        { sessionId: session.id, method: data.paymentMethod, amount: quote.subtotal, actor, description: `Walk-in parking charge - session ${sessionId}`, deviceId },
        req,
      );
      if (payment.status !== 'SUCCESSFUL') {
        throw new AppError('Walk-in payment was not successful', 402);
      }
    }
    await releaseWalkin(session.facilityId, actor, req);
    durationMinutes = quote.durationMinutes;
    charge = quote.subtotal;
  }

  const updated = await prisma.parkingSession.update({
    where: { id: sessionId },
    data: {
      exitTime: new Date(),
      status: ParkingSessionStatus.CLOSED,
      damageNotes: data.damageNotes ?? session.damageNotes,
      deviceId: deviceId ?? session.deviceId,
      syncedAt: deviceId ? new Date() : session.syncedAt,
    },
    include: sessionInclude,
  });

  if (session.spaceId) {
    await prisma.parkingSpace.update({ where: { id: session.spaceId }, data: { status: ParkingSpaceStatus.AVAILABLE } });
  }

  await AuditLogger.record({
    actor,
    action: 'session.check_out',
    entityType: 'ParkingSession',
    entityId: session.id,
    companyId: session.facility.companyId,
    beforeState: { status: session.status },
    afterState: { status: updated.status, durationMinutes, charge },
    req,
  });

  return { ...updated, durationMinutes, charge };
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
