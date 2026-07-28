import { describe, it, expect } from 'vitest';
import { BookingStatus, BookingType } from '@prisma/client';
import { validateBookingStatusTransition } from './bookingStateMachine';
import { createBookingSchema, confirmBookingSchema, lookupBookingQuerySchema, moveBookingSchema } from './bookings.schemas';

describe('Booking State Machine', () => {
  it('allows valid state transitions', () => {
    expect(() => validateBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.CHECKED_IN, BookingStatus.COMPLETED)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.CANCELLED)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.EXPIRED)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.NO_SHOW)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.COMPLETED, BookingStatus.DISPUTED)).not.toThrow();
    expect(() => validateBookingStatusTransition(BookingStatus.DISPUTED, BookingStatus.REFUNDED)).not.toThrow();
  });

  it('rejects invalid state transitions, including completed back to confirmed', () => {
    expect(() => validateBookingStatusTransition(BookingStatus.COMPLETED, BookingStatus.CONFIRMED)).toThrow('Invalid booking status transition');
    expect(() => validateBookingStatusTransition(BookingStatus.CANCELLED, BookingStatus.CHECKED_IN)).toThrow('Invalid booking status transition');
    expect(() => validateBookingStatusTransition(BookingStatus.EXPIRED, BookingStatus.CONFIRMED)).toThrow('Invalid booking status transition');
    expect(() => validateBookingStatusTransition(BookingStatus.REFUNDED, BookingStatus.CONFIRMED)).toThrow('Invalid booking status transition');
  });

  it('rejects a same-status "transition" as a conflict, not a silent no-op ("unused" - a duplicate check-in/confirm must fail cleanly, not fall through to a downstream crash)', () => {
    expect(() => validateBookingStatusTransition(BookingStatus.CHECKED_IN, BookingStatus.CHECKED_IN)).toThrow('already CHECKED_IN');
    expect(() => validateBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.CONFIRMED)).toThrow('already CONFIRMED');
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

describe('lookupBookingQuerySchema', () => {
  it('accepts a QR payload or numeric code', () => {
    expect(lookupBookingQuerySchema.safeParse({ code: 'PARKSPOT:BK-20260728-AB12:driverid:deadbeef' }).success).toBe(true);
    expect(lookupBookingQuerySchema.safeParse({ code: '482913' }).success).toBe(true);
  });

  it('rejects a code that is too short to be real', () => {
    expect(lookupBookingQuerySchema.safeParse({ code: '12' }).success).toBe(false);
  });
});

describe('moveBookingSchema', () => {
  it('requires a newFacilityId and a reason', () => {
    const result = moveBookingSchema.safeParse({
      newFacilityId: '123e4567-e89b-12d3-a456-426614174001',
      reason: 'Original lot blocked by an obstruction',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a missing reason', () => {
    expect(moveBookingSchema.safeParse({ newFacilityId: '123e4567-e89b-12d3-a456-426614174001' }).success).toBe(false);
  });
});

describe('confirmBookingSchema', () => {
  it('accepts MOBILE_MONEY and BANK', () => {
    expect(confirmBookingSchema.safeParse({ paymentMethod: 'MOBILE_MONEY' }).success).toBe(true);
    expect(confirmBookingSchema.safeParse({ paymentMethod: 'BANK' }).success).toBe(true);
  });

  it('rejects CASH - a driver has no one to hand cash to through the app', () => {
    expect(confirmBookingSchema.safeParse({ paymentMethod: 'CASH' }).success).toBe(false);
  });
});
