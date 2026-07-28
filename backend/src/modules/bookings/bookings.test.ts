import { describe, it, expect } from 'vitest';
import { BookingStatus, BookingType } from '@prisma/client';
import { validateBookingStatusTransition } from './bookingStateMachine';
import { createBookingSchema } from './bookings.schemas';

describe('Booking State Machine', () => {
  it('allows valid state transitions', () => {
    expect(() => validateBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.CHECKED_IN, BookingStatus.COMPLETED)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.CANCELLED)).not.toThrow();
  });

  it('rejects invalid state transitions', () => {
    expect(() => validateBookingStatusTransition(BookingStatus.COMPLETED, BookingStatus.CONFIRMED)).toThrow('Invalid booking status transition');
    expect(() => validateBookingStatusTransition(BookingStatus.CANCELLED, BookingStatus.CHECKED_IN)).toThrow('Invalid booking status transition');
  });
});

describe('Booking Schemas Validation', () => {
  it('validates a valid createBooking DTO', () => {
    const futureStart = new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();

    const result = createBookingSchema.safeParse({
      vehicleId: '123e4567-e89b-12d3-a456-426614174000',
      facilityId: '123e4567-e89b-12d3-a456-426614174001',
      startTime: futureStart,
      endTime: futureEnd,
      bookingType: BookingType.INSTANT,
    });

    expect(result.success).toBe(true);
  });

  it('fails if endTime is before startTime', () => {
    const futureStart = new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString();

    const result = createBookingSchema.safeParse({
      vehicleId: '123e4567-e89b-12d3-a456-426614174000',
      facilityId: '123e4567-e89b-12d3-a456-426614174001',
      startTime: futureStart,
      endTime: futureEnd,
    });

    expect(result.success).toBe(false);
  });
});
