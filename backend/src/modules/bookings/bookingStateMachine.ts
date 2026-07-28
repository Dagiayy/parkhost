import { BookingStatus } from '@prisma/client';
import { AppError } from '../../middleware/error';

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
  if (currentStatus === newStatus) {
    return;
  }

  const allowed = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(newStatus)) {
    throw new AppError(
      `Invalid booking status transition from '${currentStatus}' to '${newStatus}'`,
      400,
    );
  }
}
