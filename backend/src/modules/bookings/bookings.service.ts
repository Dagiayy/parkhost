import { Request } from 'express';
import { Role, BookingStatus, BookingType, PaymentMethod, PaymentStatus, Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { reserveSpace, releaseSpace } from '../capacity/capacity.service';
import { getFacilityPriceQuote, getCancellationFee, calculateOverstayCharge } from '../pricing/pricing.service';
import { assertCompanyScope } from '../facilities/facilities.service';
import { processPayment } from '../payments/payments.service';
import { validateBookingStatusTransition } from './bookingStateMachine';
import { CreateBookingDto, CreateBookingOnBehalfDto, AdminOverrideBookingDto, MoveBookingDto, ListAdminBookingsQuery } from './bookings.schemas';
import { AuditLogger, AuditAction } from '../../lib/audit';
import { enqueue } from '../../lib/queue';
import { NotificationService } from '../notifications/notifications.service';

type Actor = { id: string; role: Role; companyId?: string | null };

// Payment hold window (Rule #1/#6): how long a PENDING_PAYMENT booking keeps its
// atomically-reserved space before booking-expiry releases it back to the pool.
const PAYMENT_HOLD_MS = 15 * 60 * 1000;

// Phase 9 "expiration reminder" / "arrival reminder" lead times - fixed constants rather
// than per-facility config, matching the spec's own wording (it never calls these
// "configurable" the way grace period or the refund threshold are).
const HOLD_EXPIRY_REMINDER_LEAD_MS = 5 * 60 * 1000;
const ARRIVAL_REMINDER_LEAD_MS = 30 * 60 * 1000;

const CREATE_RETRY_ATTEMPTS = 5;

function generateBookingNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = randomBytes(2).toString('hex').toUpperCase();
  return `BK-${dateStr}-${randomHex}`;
}

function generateNumericCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function generateQrCode(bookingNumber: string, driverId: string): string {
  return `PARKSPOT:${bookingNumber}:${driverId.slice(0, 8)}:${randomBytes(4).toString('hex')}`;
}

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}

/**
 * Every non-driver role must be explicitly company-scoped to the booking's facility -
 * there is no "any authenticated user" fallback. This is the single place that decides
 * "can this actor touch this booking," reused by every mutating/read booking action
 * below instead of each one re-deriving its own (previously inconsistent, previously
 * missing) authorization check.
 */
function assertBookingAccess(
  booking: { driverId: string; facility: { companyId: string | null; providerId: string } },
  actor: Actor,
  staffRoles: Role[],
): void {
  if (actor.role === Role.DRIVER) {
    if (booking.driverId !== actor.id) {
      throw new AppError('Unauthorized to access this booking', 403);
    }
    return;
  }
  if (actor.role === Role.SUPER_ADMIN) return;
  if (staffRoles.includes(actor.role)) {
    assertCompanyScope(booking.facility, actor);
    return;
  }
  throw new AppError('Unauthorized to access this booking', 403);
}

const facilityScopeInclude = {
  facility: { select: { id: true, name: true, address: true, city: true, companyId: true, providerId: true } },
} as const;

export async function createBooking(driverId: string, dto: CreateBookingDto, req?: Request) {
  const actor: Actor = { id: driverId, role: Role.DRIVER };
  return createBookingCore({ driverId, dto, actor, auditAction: 'booking.create', req });
}

/**
 * Admin/Manager override: "create booking on behalf of a customer" (e.g. a phone
 * reservation). Goes through the exact same createBookingCore as the driver's own
 * self-service path - same capacity-reserve/hold-timer/audit behavior, the only
 * difference is whose driverId it's created under and who gets recorded as createdBy.
 */
export async function createBookingOnBehalf(actor: Actor, dto: CreateBookingOnBehalfDto, req?: Request) {
  const targetDriver = await prisma.user.findUnique({ where: { id: dto.driverId } });
  if (!targetDriver || targetDriver.role !== Role.DRIVER) {
    throw new AppError('driverId must refer to an existing driver account', 404);
  }
  return createBookingCore({ driverId: dto.driverId, dto, actor, createdById: actor.id, auditAction: 'booking.admin_override.create', req });
}

interface CreateBookingCoreParams {
  driverId: string;
  dto: CreateBookingDto;
  actor: Actor;
  /** Set only when the caller isn't the driver themself (admin/manager override). */
  createdById?: string;
  auditAction: AuditAction;
  req?: Request;
}

async function createBookingCore({ driverId, dto, actor, createdById, auditAction, req }: CreateBookingCoreParams) {
  // 1. Verify the target driver owns the vehicle
  const vehicle = await prisma.vehicle.findUnique({ where: { id: dto.vehicleId } });
  if (!vehicle || vehicle.driverId !== driverId) {
    throw new AppError('Vehicle not found or does not belong to driver', 404);
  }

  // 2. Verify facility exists, is active, and (for a manager acting on their own behalf,
  // not a platform-wide SUPER_ADMIN) is within the caller's company.
  const facility = await prisma.facility.findUnique({ where: { id: dto.facilityId } });
  if (!facility || facility.status !== 'APPROVED') {
    throw new AppError('Facility not found or not approved for bookings', 404);
  }
  if (facility.operationalStatus !== 'ACTIVE') {
    throw new AppError(`Facility is currently ${facility.operationalStatus}`, 400);
  }
  if (actor.role !== Role.DRIVER && actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const startTime = new Date(dto.startTime);
  const endTime = new Date(dto.endTime);

  // 3. Calculate price quote via Phase 5 pricing engine - rejects a bad/unpriceable
  // request before any capacity is ever touched.
  const quote = await getFacilityPriceQuote(dto.facilityId, startTime, endTime);

  // 4. Lock reservable capacity atomically (Rule #1) - reject before payment is even
  // attempted if the facility has nothing left.
  await reserveSpace(dto.facilityId, actor, req);

  const holdExpiresAt = new Date(Date.now() + PAYMENT_HOLD_MS);
  const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));

  let booking;
  try {
    booking = await createBookingRowWithRetry({
      driverId,
      vehicleId: dto.vehicleId,
      facilityId: dto.facilityId,
      startTime,
      endTime,
      durationMinutes,
      bookingType: dto.bookingType ?? BookingType.INSTANT,
      subtotal: quote.subtotal,
      total: quote.subtotal,
      // Snapshot the facility's *current* grace period at booking time (Rule #5) - a
      // later change to Facility.gracePeriodMinutes must never retroactively rewrite the
      // terms of an already-created booking.
      gracePeriodMinutes: facility.gracePeriodMinutes,
      holdExpiresAt,
      createdById,
    });
  } catch (error) {
    // Booking row never landed - release the space we just locked so the failure is
    // fully rolled back, not half-committed.
    await releaseSpace(dto.facilityId, actor, req).catch(() => {});
    throw error;
  }

  try {
    await enqueue(
      'booking-expiry',
      'booking-expiry-job',
      { bookingId: booking.id, facilityId: booking.facilityId },
      { delay: PAYMENT_HOLD_MS },
    );
  } catch (error) {
    // The booking row exists but has no expiry job and would hold capacity forever -
    // compensate by deleting it and releasing the space, same as a create failure above,
    // rather than leaving a phantom reservation with nothing to ever expire it.
    await prisma.booking.delete({ where: { id: booking.id } }).catch(() => {});
    await releaseSpace(dto.facilityId, actor, req).catch(() => {});
    throw error;
  }

  if (PAYMENT_HOLD_MS > HOLD_EXPIRY_REMINDER_LEAD_MS) {
    // Best-effort UX nicety, not a capacity-safety job like booking-expiry above - a
    // failure to schedule the reminder must never roll back an otherwise-successful
    // booking creation.
    await enqueue(
      'hold-expiry-reminder',
      'hold-expiry-reminder-job',
      { bookingId: booking.id },
      { delay: PAYMENT_HOLD_MS - HOLD_EXPIRY_REMINDER_LEAD_MS },
    ).catch(() => {});
  }

  await AuditLogger.record({
    actor,
    action: auditAction,
    entityType: 'Booking',
    entityId: booking.id,
    companyId: facility.companyId,
    afterState: { bookingNumber: booking.bookingNumber, status: booking.status, total: quote.subtotal, driverId },
    req,
  });

  return booking;
}

interface CreateBookingRowInput {
  driverId: string;
  vehicleId: string;
  facilityId: string;
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  bookingType: BookingType;
  subtotal: number;
  total: number;
  gracePeriodMinutes: number;
  holdExpiresAt: Date;
  createdById?: string;
}

/** bookingNumber is randomly generated and DB-unique - retries with a fresh one on a (rare) collision instead of failing the whole booking. qrCode/numericCode are deliberately left unset here - see confirmBooking, which is where the spec says they get generated. */
async function createBookingRowWithRetry(input: CreateBookingRowInput) {
  for (let attempt = 1; attempt <= CREATE_RETRY_ATTEMPTS; attempt++) {
    const bookingNumber = generateBookingNumber();
    try {
      return await prisma.booking.create({
        data: {
          bookingNumber,
          driverId: input.driverId,
          vehicleId: input.vehicleId,
          facilityId: input.facilityId,
          startTime: input.startTime,
          endTime: input.endTime,
          durationMinutes: input.durationMinutes,
          bookingType: input.bookingType,
          subtotal: new Prisma.Decimal(input.subtotal),
          serviceFee: new Prisma.Decimal(0),
          bookingFee: new Prisma.Decimal(0),
          deposit: new Prisma.Decimal(0),
          total: new Prisma.Decimal(input.total),
          status: BookingStatus.PENDING_PAYMENT,
          gracePeriodMinutes: input.gracePeriodMinutes,
          holdExpiresAt: input.holdExpiresAt,
          createdById: input.createdById,
        },
        include: {
          facility: { select: { id: true, name: true, address: true, city: true } },
          vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error) && attempt < CREATE_RETRY_ATTEMPTS) continue;
      throw error;
    }
  }
  throw new AppError('Failed to generate a unique booking number, please retry', 500);
}

/**
 * Payment resolution (CLAUDE.md's Driver Journey rule: never Confirmed without it) -
 * goes through payments.service.ts::processPayment, which is Phase 8's real ledger
 * (every attempt persists a Payment row) sitting on top of the same lib/payments
 * provider abstraction this always used. A real gateway swap is still a provider-factory
 * change, not a rewrite of this function.
 */
export async function confirmBooking(bookingId: string, actor: Actor, paymentMethod: PaymentMethod, req?: Request) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: facilityScopeInclude });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  assertBookingAccess(booking, actor, [Role.COMPANY_ADMIN]);
  validateBookingStatusTransition(booking.status, BookingStatus.CONFIRMED);

  const payment = await processPayment(
    { bookingId: booking.id, method: paymentMethod, amount: Number(booking.total), actor, description: `Booking ${booking.bookingNumber}` },
    req,
  );

  if (payment.status === PaymentStatus.FAILED) {
    throw new AppError('Payment was not successful', 402);
  }
  if (payment.status === PaymentStatus.PENDING) {
    // A real async gateway hasn't settled yet - the booking stays PENDING_PAYMENT.
    // payments.controller.ts::paymentWebhookHandler calls finalizeBookingConfirmationIfPending
    // once the payment actually succeeds. The mock provider always resolves synchronously,
    // so this branch is unreached until a real gateway is wired in.
    return booking;
  }

  return finalizeBookingConfirmationIfPending(bookingId, actor, req);
}

/**
 * The part of "confirm a booking" that only makes sense once payment has actually
 * succeeded - shared by the synchronous path above and the async webhook path (a real
 * gateway's PENDING settling later). Safe to call speculatively: no-ops if the booking
 * isn't still PENDING_PAYMENT (already confirmed, expired, cancelled, ...), so neither
 * caller needs to re-check status first.
 */
export async function finalizeBookingConfirmationIfPending(bookingId: string, actor: Actor | null, req?: Request) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: facilityScopeInclude });
  if (!booking || booking.status !== BookingStatus.PENDING_PAYMENT) {
    return booking;
  }

  // "Generate QR code + numeric fallback code on confirmation" - this is that moment,
  // not booking creation. Both columns are DB-unique, so retry with fresh codes on a
  // (rare) collision rather than failing an already-paid confirmation.
  const updated = await confirmBookingRowWithRetry(bookingId, booking.bookingNumber, booking.driverId);

  await scheduleNoShowExpiry(booking.id, booking.facilityId, booking.startTime, booking.gracePeriodMinutes);

  const arrivalReminderDelay = booking.startTime.getTime() - ARRIVAL_REMINDER_LEAD_MS - Date.now();
  if (arrivalReminderDelay > 0) {
    await enqueue('arrival-reminder', 'arrival-reminder-job', { bookingId: booking.id }, { delay: arrivalReminderDelay }).catch(() => {});
  }

  // "Booking confirmed" (Phase 9) - SMS fallback carries the numeric check-in code
  // directly in the message body (NotificationService's low-connectivity fallback), not
  // only in-app/push, since a driver relying on SMS may never open the app before arriving.
  await NotificationService.sendSafe({
    userId: booking.driverId,
    type: 'BOOKING_CONFIRMED',
    title: 'Booking confirmed',
    body: `Your reservation ${booking.bookingNumber} at ${booking.facility.name} is confirmed.`,
    payload: { bookingId: booking.id, bookingNumber: booking.bookingNumber, numericCode: updated.numericCode },
  });

  // "New reservation" notification to the facility's manager(s) - there is no
  // facility-to-attendant assignment model yet (attendants only belong to a Company, not
  // a specific Facility - see CLAUDE.md §5), so this reaches the company's admin(s) only,
  // not a facility-scoped attendant roster that doesn't exist.
  const companyAdmins = await prisma.user.findMany({
    where: { companyId: booking.facility.companyId, role: Role.COMPANY_ADMIN },
    select: { id: true },
  });
  for (const admin of companyAdmins) {
    await NotificationService.sendSafe({
      userId: admin.id,
      type: 'NEW_RESERVATION',
      title: 'New reservation',
      body: `A new reservation (${booking.bookingNumber}) was confirmed at ${booking.facility.name}.`,
      payload: { bookingId: booking.id, facilityId: booking.facilityId },
    });
  }

  await AuditLogger.record({
    actor,
    action: 'booking.confirm',
    entityType: 'Booking',
    entityId: booking.id,
    companyId: booking.facility.companyId,
    beforeState: { status: booking.status },
    afterState: { status: updated.status },
    req,
  });

  return updated;
}

async function confirmBookingRowWithRetry(bookingId: string, bookingNumber: string, driverId: string) {
  for (let attempt = 1; attempt <= CREATE_RETRY_ATTEMPTS; attempt++) {
    const numericCode = generateNumericCode();
    const qrCode = generateQrCode(bookingNumber, driverId);
    try {
      return await prisma.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CONFIRMED, holdExpiresAt: null, qrCode, numericCode, confirmedAt: new Date() },
        include: {
          facility: { select: { id: true, name: true, address: true, city: true } },
          vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
          payments: { where: { status: PaymentStatus.SUCCESSFUL }, orderBy: { createdAt: 'desc' }, take: 1, select: { id: true } },
        },
      });
    } catch (error) {
      if (isUniqueConstraintError(error) && attempt < CREATE_RETRY_ATTEMPTS) continue;
      throw error;
    }
  }
  throw new AppError('Failed to generate a unique booking code, please retry', 500);
}

async function scheduleNoShowExpiry(bookingId: string, facilityId: string, startTime: Date, gracePeriodMinutes: number) {
  const delay = Math.max(0, startTime.getTime() + gracePeriodMinutes * 60 * 1000 - Date.now());
  await enqueue('no-show-expiry', 'no-show-expiry-job', { bookingId, facilityId }, { delay });
}

export async function checkInBooking(bookingId: string, actor: Actor, req?: Request) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: facilityScopeInclude });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  assertBookingAccess(booking, actor, [Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT]);
  validateBookingStatusTransition(booking.status, BookingStatus.CHECKED_IN);

  // "Unexpired" (Phase 7 spec): a CONFIRMED booking past its own grace period should
  // already have been flipped to NO_SHOW by the scheduled job, but that job is async and
  // can lag - this is the synchronous backstop so a check-in can never squeak through on
  // a booking that's actually expired just because the job hasn't caught up yet.
  const graceDeadline = booking.startTime.getTime() + booking.gracePeriodMinutes * 60 * 1000;
  if (Date.now() > graceDeadline) {
    throw new AppError('This booking\'s grace period has expired - it should be marked no-show, not checked in', 409);
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: BookingStatus.CHECKED_IN, checkedInAt: new Date() },
  });

  await AuditLogger.record({
    actor,
    action: 'booking.check_in',
    entityType: 'Booking',
    entityId: booking.id,
    companyId: booking.facility.companyId,
    beforeState: { status: booking.status },
    afterState: { status: updated.status },
    req,
  });

  return updated;
}

export async function checkOutBooking(bookingId: string, actor: Actor, paymentMethod: PaymentMethod | undefined, req?: Request, deviceId?: string) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { ...facilityScopeInclude, facility: { include: { pricing: true } } },
  });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  assertBookingAccess(booking, actor, [Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT]);
  validateBookingStatusTransition(booking.status, BookingStatus.COMPLETED);

  const now = new Date();
  const overstayMinutes = Math.max(0, Math.round((now.getTime() - booking.endTime.getTime()) / 60000));
  const overstayCharge =
    overstayMinutes > 0 && booking.facility.pricing
      ? calculateOverstayCharge({ overstayChargePerHour: Number(booking.facility.pricing.overstayChargePerHour) }, overstayMinutes)
      : 0;

  // "Confirm payment (Phase 8)" - only called when there's actually an outstanding
  // overstay balance (the base fare was already paid at confirmation). Gates the
  // checkout exactly like confirmBooking gates CONFIRMED: no checkout without payment
  // resolving first. Unlike confirmBooking, this doesn't support an async-PENDING
  // outcome - a real gateway returning 'pending' here would need the checkout held open
  // and finished via webhook the way booking confirmation is, which isn't built out (the
  // mock provider never returns 'pending', so this is a real but currently-unreached gap,
  // not a silent one).
  if (overstayCharge > 0) {
    if (!paymentMethod) {
      throw new AppError('paymentMethod is required to check out - there is an outstanding overstay charge', 400);
    }
    const payment = await processPayment(
      { bookingId: booking.id, method: paymentMethod, amount: overstayCharge, actor, description: `Overstay charge - booking ${booking.bookingNumber}`, deviceId },
      req,
    );
    if (payment.status !== PaymentStatus.SUCCESSFUL) {
      throw new AppError('Overstay payment was not successful', 402);
    }
  }

  // Releases the reservable-capacity unit this booking has held since PENDING_PAYMENT
  // (Rule #1's counterpart - the space frees up the moment the vehicle actually leaves).
  await releaseSpace(booking.facilityId, actor, req);

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: { status: BookingStatus.COMPLETED, checkedOutAt: now },
  });

  await AuditLogger.record({
    actor,
    action: 'booking.check_out',
    entityType: 'Booking',
    entityId: booking.id,
    companyId: booking.facility.companyId,
    beforeState: { status: booking.status },
    afterState: { status: updated.status },
    metadata: { overstayMinutes, overstayCharge },
    req,
  });

  return { ...updated, overstayMinutes, overstayCharge };
}

export async function cancelBooking(bookingId: string, actor: Actor, reason: string | undefined, req?: Request) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { facility: { include: { pricing: true } } },
  });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  assertBookingAccess(booking, actor, [Role.COMPANY_ADMIN]);
  validateBookingStatusTransition(booking.status, BookingStatus.CANCELLED);

  // Phase 5's own cancellation-fee rule (flat fee, see pricing.service.ts::getCancellationFee) -
  // not reinvented here. A booking that never reached CONFIRMED never actually paid
  // anything, so there's nothing to charge a cancellation fee against.
  const cancellationFee =
    booking.status === BookingStatus.CONFIRMED && booking.facility.pricing
      ? new Prisma.Decimal(getCancellationFee({ cancellationFee: Number(booking.facility.pricing.cancellationFee) }))
      : new Prisma.Decimal(0);

  if (booking.status === BookingStatus.PENDING_PAYMENT || booking.status === BookingStatus.CONFIRMED) {
    await releaseSpace(booking.facilityId, actor, req);
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: BookingStatus.CANCELLED,
      cancelledAt: new Date(),
      cancelledByRole: actor.role,
      cancelledById: actor.id,
      cancellationReason: reason,
      cancellationFee,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'booking.cancel',
    entityType: 'Booking',
    entityId: booking.id,
    companyId: booking.facility.companyId,
    beforeState: { status: booking.status },
    afterState: { status: updated.status, cancellationFee: cancellationFee.toString() },
    req,
  });

  await NotificationService.sendSafe({
    userId: booking.driverId,
    type: 'CANCELLATION',
    title: 'Booking cancelled',
    body: `Your reservation ${booking.bookingNumber} was cancelled.${cancellationFee.greaterThan(0) ? ` A cancellation fee of ${cancellationFee} ETB applies.` : ''}`,
    payload: { bookingId: booking.id, bookingNumber: booking.bookingNumber, cancellationFee: cancellationFee.toNumber() },
  });

  return updated;
}

/** System-job counterpart to cancelBooking - `actor: null` (never a fabricated user id: AuditLog.actorId is a real FK to User, so any non-null, non-existent id would silently fail the audit write). */
export async function processHoldExpiry(bookingId: string): Promise<void> {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.PENDING_PAYMENT) {
    return;
  }

  await releaseSpace(booking.facilityId, null);

  await prisma.booking.update({ where: { id: bookingId }, data: { status: BookingStatus.EXPIRED } });

  await AuditLogger.record({
    actor: null,
    action: 'booking.hold_expired',
    entityType: 'Booking',
    entityId: booking.id,
    afterState: { status: BookingStatus.EXPIRED },
  });
}

export async function processNoShowExpiry(bookingId: string): Promise<void> {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.CONFIRMED || booking.checkedInAt) {
    return;
  }

  // Self-correcting: an admin override (adminOverrideBooking's MODIFY_TIMES) can push
  // startTime later without this job being rescheduled. Rather than requiring every
  // caller that touches startTime/gracePeriodMinutes to also reach into the queue and
  // reschedule a delayed job by id, the job re-derives the real deadline from the current
  // row on every fire and just re-enqueues itself for the remainder if it fired early.
  const deadline = booking.startTime.getTime() + booking.gracePeriodMinutes * 60 * 1000;
  const remaining = deadline - Date.now();
  if (remaining > 0) {
    await enqueue('no-show-expiry', 'no-show-expiry-job', { bookingId: booking.id, facilityId: booking.facilityId }, { delay: remaining });
    return;
  }

  await releaseSpace(booking.facilityId, null);

  await prisma.booking.update({ where: { id: bookingId }, data: { status: BookingStatus.NO_SHOW, noShowAt: new Date() } });

  await AuditLogger.record({
    actor: null,
    action: 'booking.no_show',
    entityType: 'Booking',
    entityId: booking.id,
    afterState: { status: BookingStatus.NO_SHOW },
  });
}

/** Phase 9 "expiration reminder" - fires only if the hold is still live; a no-op if the driver already paid, cancelled, or the hold already expired. */
export async function processHoldExpiryReminder(bookingId: string): Promise<void> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { driver: { select: { id: true } } },
  });
  if (!booking || booking.status !== BookingStatus.PENDING_PAYMENT) {
    return;
  }

  await NotificationService.sendSafe({
    userId: booking.driverId,
    type: 'EXPIRATION_REMINDER',
    title: 'Your reservation hold is about to expire',
    body: `Complete payment for booking ${booking.bookingNumber} soon - your held space will be released shortly.`,
    payload: { bookingId: booking.id, bookingNumber: booking.bookingNumber },
  });
}

/** Phase 9 "arrival reminder" - fires only if the booking is still CONFIRMED (not yet checked in, not cancelled/no-show). */
export async function processArrivalReminder(bookingId: string): Promise<void> {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.CONFIRMED) {
    return;
  }

  await NotificationService.sendSafe({
    userId: booking.driverId,
    type: 'ARRIVAL_REMINDER',
    title: 'Your parking reservation starts soon',
    body: `Booking ${booking.bookingNumber} starts soon. Check-in code: ${booking.numericCode ?? 'see app'}.`,
    payload: { bookingId: booking.id, bookingNumber: booking.bookingNumber, numericCode: booking.numericCode },
  });
}

export async function getBookingById(bookingId: string, actor: Actor) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      facility: { select: { id: true, name: true, address: true, city: true, companyId: true, providerId: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
      driver: { select: { id: true, name: true, email: true, phone: true } },
      payments: { where: { status: PaymentStatus.SUCCESSFUL }, orderBy: { createdAt: 'desc' }, take: 1, select: { id: true } },
    },
  });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  assertBookingAccess(booking, actor, [Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT]);

  return booking;
}

/** Attendant/manager check-in entry point: resolve the QR payload or numeric code the gate staff actually has, into a booking. */
export async function lookupBookingByCode(code: string, actor: Actor) {
  const booking = await prisma.booking.findFirst({
    where: { OR: [{ qrCode: code }, { numericCode: code }] },
    include: {
      facility: { select: { id: true, name: true, address: true, city: true, companyId: true, providerId: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
      driver: { select: { id: true, name: true, phone: true } },
    },
  });
  if (!booking) {
    throw new AppError('No booking found for this code', 404);
  }

  assertBookingAccess(booking, actor, [Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT]);

  return booking;
}

export async function listDriverBookings(driverId: string, status?: BookingStatus) {
  return prisma.booking.findMany({
    where: { driverId, status: status ?? undefined },
    include: {
      facility: { select: { id: true, name: true, address: true, city: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
      payments: { where: { status: PaymentStatus.SUCCESSFUL }, orderBy: { createdAt: 'desc' }, take: 1, select: { id: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listFacilityBookings(facilityId: string, actor: Actor, status?: BookingStatus) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  return prisma.booking.findMany({
    where: { facilityId, status: status ?? undefined },
    include: {
      driver: { select: { id: true, name: true, phone: true, email: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
    },
    orderBy: { startTime: 'asc' },
  });
}

export async function listAdminBookings(query: ListAdminBookingsQuery) {
  const { status, search, dateFrom, dateTo, page, pageSize } = query;
  const whereClause: Prisma.BookingWhereInput = {
    status: status ?? undefined,
    ...(dateFrom || dateTo
      ? { startTime: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } }
      : {}),
    ...(search
      ? {
          OR: [
            { bookingNumber: { contains: search, mode: 'insensitive' } },
            { numericCode: { contains: search } },
            { driver: { name: { contains: search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [bookings, total] = await prisma.$transaction([
    prisma.booking.findMany({
      where: whereClause,
      include: {
        facility: { select: { id: true, name: true, city: true, address: true } },
        driver: { select: { id: true, name: true, phone: true, email: true } },
        vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
        payments: { select: { id: true, method: true, status: true, amount: true }, orderBy: { createdAt: 'desc' } },
        session: { select: { id: true } },
        _count: { select: { incidents: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.booking.count({ where: whereClause }),
  ]);

  return { bookings, total, page, pageSize };
}

export async function adminOverrideBooking(bookingId: string, actor: Actor, dto: AdminOverrideBookingDto, req?: Request) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: facilityScopeInclude });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(booking.facility, actor);
  }

  let updatedStatus = booking.status;
  let newStartTime = booking.startTime;
  let newEndTime = booking.endTime;
  let newSubtotal = booking.subtotal;
  let newTotal = booking.total;

  if (dto.action === 'CANCEL') {
    validateBookingStatusTransition(booking.status, BookingStatus.CANCELLED);
    if (booking.status === BookingStatus.PENDING_PAYMENT || booking.status === BookingStatus.CONFIRMED) {
      await releaseSpace(booking.facilityId, actor, req);
    }
    updatedStatus = BookingStatus.CANCELLED;
  } else if (dto.action === 'FORCE_CONFIRM') {
    validateBookingStatusTransition(booking.status, BookingStatus.CONFIRMED);
    updatedStatus = BookingStatus.CONFIRMED;
  } else if (dto.action === 'MODIFY_TIMES') {
    if (booking.status !== BookingStatus.PENDING_PAYMENT && booking.status !== BookingStatus.CONFIRMED) {
      throw new AppError(`Cannot modify arrival/departure on a booking that is already ${booking.status}`, 409);
    }
    newStartTime = new Date(dto.newStartTime!);
    newEndTime = new Date(dto.newEndTime!);
    // Rescheduling changes the duration, so it must go back through the same isolated
    // pricing function every other quote uses - never hand-adjust subtotal/total here.
    const quote = await getFacilityPriceQuote(booking.facilityId, newStartTime, newEndTime);
    newSubtotal = new Prisma.Decimal(quote.subtotal);
    newTotal = new Prisma.Decimal(quote.subtotal);
  } else if (dto.action === 'RECORD_NO_SHOW') {
    // Manual counterpart to processNoShowExpiry's automatic sweep - same guard (only a
    // CONFIRMED booking that never checked in can go NO_SHOW) and same capacity release,
    // just admin-triggered instead of waiting out the grace-period timer.
    if (booking.status !== BookingStatus.CONFIRMED || booking.checkedInAt) {
      throw new AppError('Only a confirmed booking that has not checked in can be recorded as a no-show', 409);
    }
    await releaseSpace(booking.facilityId, actor, req);
    updatedStatus = BookingStatus.NO_SHOW;
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: updatedStatus,
      startTime: newStartTime,
      endTime: newEndTime,
      subtotal: newSubtotal,
      total: newTotal,
      cancelledAt: dto.action === 'CANCEL' ? new Date() : booking.cancelledAt,
      cancelledByRole: dto.action === 'CANCEL' ? actor.role : booking.cancelledByRole,
      cancelledById: dto.action === 'CANCEL' ? actor.id : booking.cancelledById,
      cancellationReason: dto.action === 'CANCEL' ? dto.reason : booking.cancellationReason,
      confirmedAt: dto.action === 'FORCE_CONFIRM' ? new Date() : booking.confirmedAt,
      noShowAt: dto.action === 'RECORD_NO_SHOW' ? new Date() : booking.noShowAt,
    },
  });

  const auditActionMap: Record<string, AuditAction> = {
    CANCEL: 'booking.admin_override.cancel',
    MODIFY_TIMES: 'booking.admin_override.modify_times',
    FORCE_CONFIRM: 'booking.admin_override.force_confirm',
    RECORD_NO_SHOW: 'booking.admin_override.record_no_show',
  };

  await AuditLogger.record({
    actor,
    action: auditActionMap[dto.action],
    entityType: 'Booking',
    entityId: booking.id,
    companyId: booking.facility.companyId,
    beforeState: { status: booking.status, startTime: booking.startTime, endTime: booking.endTime, total: booking.total.toString() },
    afterState: { status: updated.status, startTime: updated.startTime, endTime: updated.endTime, total: updated.total.toString(), reason: dto.reason },
    req,
  });

  return updated;
}

const MOVABLE_STATUSES: BookingStatus[] = [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN];

/**
 * Manual space-move: the attendant/manager reassigns a booking to a different facility
 * because the originally-reserved one can't be honored (blocked, over-subscribed, closed
 * mid-shift). "Another available space within the facility" has no finer meaning than
 * this in the current data model - Facility.reservableCapacity is a flat pool with no
 * individual space/zone/floor entity yet (CLAUDE.md's Capacity Model section: that
 * granularity is still deferred), so the facility-level pool is the only "space" this
 * system can actually move a booking between.
 *
 * Always goes through capacity.service.ts's reserveSpace/releaseSpace - never a raw
 * `UPDATE Booking SET facilityId = ...`, which would silently leave the old facility's
 * counter permanently over-counted and the new one under-counted (a direct Rule #1
 * violation). Reserves the new facility's space *before* releasing the old one, so the
 * booking is never left holding zero capacity anywhere mid-operation; if the new facility
 * has nothing available, reserveSpace throws before anything else changes.
 */
export async function moveBookingFacility(bookingId: string, actor: Actor, dto: MoveBookingDto, req?: Request) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: facilityScopeInclude });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }
  assertBookingAccess(booking, actor, [Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT]);

  if (!MOVABLE_STATUSES.includes(booking.status)) {
    throw new AppError(`Cannot move a booking that is ${booking.status}`, 409);
  }
  if (dto.newFacilityId === booking.facilityId) {
    throw new AppError('newFacilityId must be different from the booking\'s current facility', 400);
  }

  const newFacility = await prisma.facility.findUnique({ where: { id: dto.newFacilityId } });
  if (!newFacility || newFacility.status !== 'APPROVED') {
    throw new AppError('Destination facility not found or not approved for bookings', 404);
  }
  if (newFacility.operationalStatus !== 'ACTIVE') {
    throw new AppError(`Destination facility is currently ${newFacility.operationalStatus}`, 400);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(newFacility, actor);
  }

  // Re-price against the destination facility's own rates for the same window - never
  // carry over the old facility's subtotal/total, which reflected different pricing.
  const quote = await getFacilityPriceQuote(dto.newFacilityId, booking.startTime, booking.endTime);

  await reserveSpace(dto.newFacilityId, actor, req);
  try {
    await releaseSpace(booking.facilityId, actor, req);
  } catch (error) {
    // Old facility failed to release (shouldn't happen - it was holding this booking's
    // unit) - compensate by releasing the new reservation so the booking doesn't end up
    // double-counted across two facilities.
    await releaseSpace(dto.newFacilityId, actor, req).catch(() => {});
    throw error;
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      facilityId: dto.newFacilityId,
      subtotal: new Prisma.Decimal(quote.subtotal),
      total: new Prisma.Decimal(quote.subtotal),
    },
  });

  // Keep a linked ParkingSession's denormalized facilityId in sync (only ever matters
  // for a CHECKED_IN booking with an open session - a no-op update otherwise). Plain
  // Prisma model access, not a sessions.service.ts import: importing it here would create
  // a cycle, since sessions.service.ts already imports from this file.
  await prisma.parkingSession.updateMany({
    where: { bookingId, status: 'ACTIVE' },
    data: { facilityId: dto.newFacilityId },
  });

  await AuditLogger.record({
    actor,
    action: 'booking.space_move',
    entityType: 'Booking',
    entityId: booking.id,
    companyId: newFacility.companyId,
    beforeState: { facilityId: booking.facilityId, total: booking.total.toString() },
    afterState: { facilityId: updated.facilityId, total: updated.total.toString(), reason: dto.reason },
    req,
  });

  return updated;
}
