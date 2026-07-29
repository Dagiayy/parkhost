import { Job } from 'bullmq';
import { BookingStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';
import { AuditLogger } from '../lib/audit';
import { NotificationService } from '../modules/notifications/notifications.service';

/**
 * Repeatable sweep (registered in lib/queue/scheduler.ts) - finds CHECKED_IN bookings
 * still occupying a space past their booked departure and alerts *before* the next
 * reservation on that space is affected (Rule #7). `actor: null` here, not a fabricated
 * user id - AuditLog.actorId is a real FK to User, so anything else silently fails the
 * audit write inside AuditLogger's swallowed catch.
 */
export async function processOverstayDetection(_job?: Job): Promise<void> {
  const now = new Date();

  const overstayedBookings = await prisma.booking.findMany({
    where: {
      status: BookingStatus.CHECKED_IN,
      endTime: { lte: now },
      checkedOutAt: null,
      // One alert per overstay episode, not one every 5-minute sweep tick until the
      // vehicle finally checks out - overstayAlertedAt is cleared implicitly by checkout
      // (a new booking never inherits it).
      overstayAlertedAt: null,
    },
    include: {
      facility: { select: { id: true, name: true, companyId: true } },
      driver: { select: { id: true, name: true, phone: true } },
    },
  });

  if (overstayedBookings.length === 0) {
    return;
  }

  logger.warn({ count: overstayedBookings.length }, 'Overstay detection sweep found overstayed checked-in bookings');

  for (const booking of overstayedBookings) {
    const overstayMinutes = Math.round((now.getTime() - booking.endTime.getTime()) / (1000 * 60));

    logger.warn(
      { bookingId: booking.id, facilityId: booking.facilityId, facilityName: booking.facility.name, driverName: booking.driver.name, overstayMinutes },
      `OVERSTAY ALERT: Booking ${booking.bookingNumber} at ${booking.facility.name} has overstayed by ${overstayMinutes} minutes`,
    );

    await prisma.booking.update({ where: { id: booking.id }, data: { overstayAlertedAt: now } });

    await NotificationService.sendSafe({
      userId: booking.driverId,
      type: 'OVERSTAY_WARNING',
      title: 'Overstay warning',
      body: `Your vehicle is still parked at ${booking.facility.name}, ${overstayMinutes} minutes past your reserved time. Additional charges may apply.`,
      payload: { bookingId: booking.id, bookingNumber: booking.bookingNumber, overstayMinutes },
    });

    await AuditLogger.record({
      actor: null,
      action: 'booking.overstay_alert',
      entityType: 'Booking',
      entityId: booking.id,
      companyId: booking.facility.companyId,
      metadata: { overstayMinutes, bookingNumber: booking.bookingNumber },
    });
  }
}
