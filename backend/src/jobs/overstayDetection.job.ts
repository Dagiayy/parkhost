import { Job } from 'bullmq';
import { PrismaClient, BookingStatus, Role } from '@prisma/client';
import { logger } from '../lib/logger';
import { AuditLogger } from '../lib/audit';

const prisma = new PrismaClient();

export async function processOverstayDetection(job?: Job): Promise<void> {
  const now = new Date();
  
  // Find active checked-in bookings that have passed their expected departure time (Rule #7)
  const overstayedBookings = await prisma.booking.findMany({
    where: {
      status: BookingStatus.CHECKED_IN,
      endTime: { lte: now },
      checkedOutAt: null,
    },
    include: {
      facility: { select: { id: true, name: true, companyId: true } },
      driver: { select: { id: true, name: true, phone: true } },
    },
  });

  if (overstayedBookings.length === 0) {
    return;
  }

  logger.warn(
    { count: overstayedBookings.length },
    'Overstay detection sweep found overstayed checked-in bookings',
  );

  for (const booking of overstayedBookings) {
    const overstayMinutes = Math.round((now.getTime() - new Date(booking.endTime).getTime()) / (1000 * 60));

    logger.warn(
      {
        bookingId: booking.id,
        facilityId: booking.facilityId,
        facilityName: booking.facility.name,
        driverName: booking.driver.name,
        overstayMinutes,
      },
      `OVERSTAY ALERT: Booking ${booking.bookingNumber} at ${booking.facility.name} has overstayed by ${overstayMinutes} minutes`,
    );

    await AuditLogger.record({
      actor: { id: 'SYSTEM_JOB', role: Role.SUPER_ADMIN },
      action: 'booking.overstay_alert',
      entityType: 'Booking',
      entityId: booking.id,
      companyId: booking.facility.companyId,
      metadata: { overstayMinutes, bookingNumber: booking.bookingNumber },
    });
  }
}
