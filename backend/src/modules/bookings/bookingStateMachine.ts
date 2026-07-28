import { BookingStatus } from '@prisma/client';
import { AppError } from '../../lib/errors';

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING_PAYMENT: [
    BookingStatus.CONFIRMED,
    BookingStatus.EXPIRED,
    BookingStatus.CANCELLED,
  ],
  CONFIRMED: [
    BookingStatus.CHECKED_IN,
    BookingStatus.CANCELLED,
    BookingStatus.NO_SHOW,
    BookingStatus.DISPUTED,
  ],
  CHECKED_IN: [
    BookingStatus.COMPLETED,
    BookingStatus.DISPUTED,
  ],
  COMPLETED: [
    BookingStatus.DISPUTED,
    BookingStatus.REFUNDED,
  ],
  CANCELLED: [BookingStatus.DISPUTED],
  EXPIRED: [],
  NO_SHOW: [BookingStatus.DISPUTED],
  DISPUTED: [BookingStatus.REFUNDED],
  REFUNDED: [],
};

export function validateBookingStatusTransition(
  currentStatus: BookingStatus,
  newStatus: BookingStatus,
): void {
  // A same-status call is not a no-op - every caller (confirmBooking, checkInBooking,
  // checkOutBooking, cancelBooking, ...) represents an actual state change being
  // attempted, so "already there" is a conflict to reject (409: "unused" per the Phase 7
  // spec - a booking that's already CHECKED_IN must not silently re-check-in on a
  // duplicate scan), not a silent success. Letting this fall through used to mean a
  // duplicate check-in request passed this guard and only failed later, on the
  // ParkingSession.bookingId unique constraint, as a raw unhandled 500 - and worse, a
  // duplicate confirm-payment request would have silently re-charged and regenerated a
  // fresh QR/numeric code pair, invalidating the ones already issued to the driver.
  if (currentStatus === newStatus) {
    throw new AppError(
      `This booking is already ${currentStatus} - it cannot be transitioned to ${newStatus} again`,
      409,
    );
  }

  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(newStatus)) {
    throw new AppError(
      `Invalid booking status transition from '${currentStatus}' to '${newStatus}'`,
      400,
    );
  }
}
