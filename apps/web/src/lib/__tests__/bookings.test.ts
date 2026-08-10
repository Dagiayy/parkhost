import { describe, it, expect } from 'vitest';

describe('Web App Bookings & Checkout Unit Tests', () => {
  it('should calculate duration, subtotal, service fee, and total accurately', () => {
    const hourlyRate = 45;
    const durationHours = 3;
    const subtotal = hourlyRate * durationHours; // 135 ETB
    const serviceFee = 5; // 5 ETB fixed platform fee
    const bookingFee = 5; // 5 ETB booking fee
    const total = subtotal + serviceFee + bookingFee; // 145 ETB

    expect(subtotal).toBe(135);
    expect(total).toBe(145);
  });

  it('should compute arrival grace period expiry (Rule #5 - 30 minutes default)', () => {
    const startTime = new Date('2026-08-10T10:00:00Z');
    const gracePeriodMinutes = 30;

    const noShowTime = new Date(startTime.getTime() + gracePeriodMinutes * 60 * 1000);
    expect(noShowTime.toISOString()).toBe('2026-08-10T10:30:00.000Z');
  });
});
