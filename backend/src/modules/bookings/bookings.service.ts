import { Request } from 'express';
import { PrismaClient, Role, BookingStatus, BookingType, Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';
import { AppError } from '../../middleware/error';
import { capacityService } from '../capacity/capacity.service';
import { getFacilityPriceQuote } from '../pricing/pricing.service';
import { validateBookingStatusTransition } from './bookingStateMachine';
import { CreateBookingDto, AdminOverrideBookingDto } from './bookings.schemas';
import { AuditLogger, AuditAction } from '../../lib/audit';
import { queueJob } from '../../lib/queue';

const prisma = new PrismaClient();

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

export async function createBooking(
  driverId: string,
  dto: CreateBookingDto,
  req?: Request,
) {
  // 1. Verify driver owns vehicle
  const vehicle = await prisma.vehicle.findUnique({
    where: { id: dto.vehicleId },
  });
  if (!vehicle || vehicle.driverId !== driverId) {
    throw new AppError('Vehicle not found or does not belong to driver', 404);
  }

  // 2. Verify facility exists and is active
  const facility = await prisma.facility.findUnique({
    where: { id: dto.facilityId },
  });
  if (!facility || facility.status !== 'APPROVED') {
    throw new AppError('Facility not found or not approved for bookings', 404);
  }
  if (facility.operationalStatus !== 'ACTIVE') {
    throw new AppError(`Facility is currently ${facility.operationalStatus}`, 400);
  }

  const startTime = new Date(dto.startTime);
  const endTime = new Date(dto.endTime);

  // 3. Calculate price quote via Phase 5 pricing engine
  const quote = await getFacilityPriceQuote(dto.facilityId, startTime, endTime);

  // 4. Lock reservable capacity atomically (Rule #1)
  await capacityService.reserveSpace(dto.facilityId);

  // 5. Generate codes & hold expiration (15 minutes)
  const bookingNumber = generateBookingNumber();
  const numericCode = generateNumericCode();
  const qrCode = generateQrCode(bookingNumber, driverId);
  const holdExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

  const durationMinutes = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60));

  try {
    const booking = await prisma.booking.create({
      data: {
        bookingNumber,
        driverId,
        vehicleId: dto.vehicleId,
        facilityId: dto.facilityId,
        startTime,
        endTime,
        durationMinutes,
        bookingType: dto.bookingType ?? BookingType.INSTANT,
        subtotal: new Prisma.Decimal(quote.subtotal),
        serviceFee: new Prisma.Decimal(0),
        bookingFee: new Prisma.Decimal(0),
        deposit: new Prisma.Decimal(0),
        total: new Prisma.Decimal(quote.subtotal),
        status: BookingStatus.PENDING_PAYMENT,
        qrCode,
        numericCode,
        holdExpiresAt,
      },
      include: {
        facility: { select: { id: true, name: true, address: true, city: true } },
        vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
      },
    });

    // Enqueue 15-minute hold expiry delayed job (Rule #1, #6)
    await queueJob('booking-expiry', {
      bookingId: booking.id,
      facilityId: booking.facilityId,
    }, 15 * 60 * 1000);

    await AuditLogger.record({
      actor: { id: driverId, role: Role.DRIVER },
      action: 'booking.create',
      entityType: 'Booking',
      entityId: booking.id,
      companyId: facility.companyId,
      afterState: { bookingNumber, status: booking.status, total: quote.subtotal },
      req,
    });

    return booking;
  } catch (error) {
    // If creation fails after capacity was locked, release space to keep counter consistent
    await capacityService.releaseSpace(dto.facilityId).catch(() => {});
    throw error;
  }
}

export async function confirmBooking(
  bookingId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  req?: Request,
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { facility: true },
  });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  validateBookingStatusTransition(booking.status, BookingStatus.CONFIRMED);

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: BookingStatus.CONFIRMED,
      holdExpiresAt: null,
    },
    include: {
      facility: { select: { id: true, name: true, address: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
    },
  });

  // Schedule no-show expiry delayed job at (startTime + gracePeriodMinutes)
  const gracePeriodMs = (booking.gracePeriodMinutes || 30) * 60 * 1000;
  const noShowDelay = Math.max(0, new Date(booking.startTime).getTime() + gracePeriodMs - Date.now());

  await queueJob('booking-expiry', {
    bookingId: booking.id,
    facilityId: booking.facilityId,
  }, noShowDelay);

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

export async function cancelBooking(
  bookingId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  reason?: string,
  req?: Request,
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { facility: { include: { pricing: true } } },
  });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  // Driver can only cancel their own booking; Manager/Attendant checked via company scope
  if (actor.role === Role.DRIVER && booking.driverId !== actor.id) {
    throw new AppError('Unauthorized to cancel this booking', 403);
  }

  validateBookingStatusTransition(booking.status, BookingStatus.CANCELLED);

  // Calculate cancellation fee
  let cancellationFee = new Prisma.Decimal(0);
  if (booking.facility.pricing) {
    const hoursUntilStart = (new Date(booking.startTime).getTime() - Date.now()) / (1000 * 60 * 60);
    // If cancelling less than 2 hours before arrival, apply facility cancellation fee
    if (hoursUntilStart < 2) {
      cancellationFee = booking.facility.pricing.cancellationFee;
    }
  }

  // Release reservable capacity atomically (Rule #1, #6)
  if (booking.status === BookingStatus.PENDING_PAYMENT || booking.status === BookingStatus.CONFIRMED) {
    await capacityService.releaseSpace(booking.facilityId);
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

  return updated;
}

export async function processHoldExpiry(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.PENDING_PAYMENT) {
    return;
  }

  await capacityService.releaseSpace(booking.facilityId);

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: BookingStatus.EXPIRED },
  });

  await AuditLogger.record({
    actor: { id: 'SYSTEM_JOB', role: Role.SUPER_ADMIN },
    action: 'booking.hold_expired',
    entityType: 'Booking',
    entityId: booking.id,
    afterState: { status: BookingStatus.EXPIRED },
  });
}

export async function processNoShowExpiry(bookingId: string) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== BookingStatus.CONFIRMED || booking.checkedInAt) {
    return;
  }

  await capacityService.releaseSpace(booking.facilityId);

  await prisma.booking.update({
    where: { id: bookingId },
    data: { status: BookingStatus.NO_SHOW },
  });

  await AuditLogger.record({
    actor: { id: 'SYSTEM_JOB', role: Role.SUPER_ADMIN },
    action: 'booking.no_show',
    entityType: 'Booking',
    entityId: booking.id,
    afterState: { status: BookingStatus.NO_SHOW },
  });
}

export async function getBookingById(
  bookingId: string,
  actor: { id: string; role: Role; companyId?: string | null },
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      facility: { select: { id: true, name: true, address: true, city: true, companyId: true, providerId: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
      driver: { select: { id: true, name: true, email: true, phone: true } },
    },
  });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (actor.role === Role.DRIVER && booking.driverId !== actor.id) {
    throw new AppError('Unauthorized to access this booking', 403);
  }

  return booking;
}

export async function listDriverBookings(driverId: string, status?: BookingStatus) {
  return prisma.booking.findMany({
    where: {
      driverId,
      status: status ?? undefined,
    },
    include: {
      facility: { select: { id: true, name: true, address: true, city: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listFacilityBookings(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  status?: BookingStatus,
) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }

  if (actor.role !== Role.SUPER_ADMIN) {
    const inScope = (facility.companyId && facility.companyId === actor.companyId) || facility.providerId === actor.id;
    if (!inScope) {
      throw new AppError('Unauthorized to view bookings for this facility', 403);
    }
  }

  return prisma.booking.findMany({
    where: {
      facilityId,
      status: status ?? undefined,
    },
    include: {
      driver: { select: { id: true, name: true, phone: true, email: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
    },
    orderBy: { startTime: 'asc' },
  });
}

export async function listAdminBookings(status?: BookingStatus, search?: string) {
  const whereClause: Prisma.BookingWhereInput = {
    status: status ?? undefined,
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

  return prisma.booking.findMany({
    where: whereClause,
    include: {
      facility: { select: { id: true, name: true, city: true } },
      driver: { select: { id: true, name: true, phone: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });
}

export async function adminOverrideBooking(
  bookingId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  dto: AdminOverrideBookingDto,
  req?: Request,
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { facility: true },
  });
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (actor.role !== Role.SUPER_ADMIN) {
    const inScope = (booking.facility.companyId && booking.facility.companyId === actor.companyId) || booking.facility.providerId === actor.id;
    if (!inScope) {
      throw new AppError('Unauthorized to override this booking', 403);
    }
  }

  let updatedStatus = booking.status;
  let newStartTime = booking.startTime;
  let newEndTime = booking.endTime;

  if (dto.action === 'CANCEL') {
    validateBookingStatusTransition(booking.status, BookingStatus.CANCELLED);
    if (booking.status === BookingStatus.PENDING_PAYMENT || booking.status === BookingStatus.CONFIRMED) {
      await capacityService.releaseSpace(booking.facilityId);
    }
    updatedStatus = BookingStatus.CANCELLED;
  } else if (dto.action === 'FORCE_CONFIRM') {
    validateBookingStatusTransition(booking.status, BookingStatus.CONFIRMED);
    updatedStatus = BookingStatus.CONFIRMED;
  } else if (dto.action === 'MODIFY_TIMES') {
    newStartTime = new Date(dto.newStartTime!);
    newEndTime = new Date(dto.newEndTime!);
  }

  const updated = await prisma.booking.update({
    where: { id: bookingId },
    data: {
      status: updatedStatus,
      startTime: newStartTime,
      endTime: newEndTime,
      cancelledAt: dto.action === 'CANCEL' ? new Date() : booking.cancelledAt,
      cancelledByRole: dto.action === 'CANCEL' ? actor.role : booking.cancelledByRole,
      cancelledById: dto.action === 'CANCEL' ? actor.id : booking.cancelledById,
      cancellationReason: dto.action === 'CANCEL' ? dto.reason : booking.cancellationReason,
    },
  });

  const auditActionMap: Record<string, AuditAction> = {
    CANCEL: 'booking.admin_override.cancel',
    MODIFY_TIMES: 'booking.admin_override.modify_times',
    FORCE_CONFIRM: 'booking.admin_override.force_confirm',
  };

  await AuditLogger.record({
    actor,
    action: auditActionMap[dto.action],
    entityType: 'Booking',
    entityId: booking.id,
    companyId: booking.facility.companyId,
    beforeState: { status: booking.status, startTime: booking.startTime, endTime: booking.endTime },
    afterState: { status: updated.status, startTime: updated.startTime, endTime: updated.endTime, reason: dto.reason },
    req,
  });

  return updated;
}
