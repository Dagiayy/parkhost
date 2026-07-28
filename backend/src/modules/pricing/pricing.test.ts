import { describe, expect, it } from 'vitest';
import {
  calculateOverstayCharge,
  calculatePriceQuote,
  FacilityPricingConfig,
  getCancellationFee,
  PricingValidationError,
} from './pricing.service';
import { createPriceChangeRequestSchema, reviewPriceChangeRequestSchema } from './pricing.schemas';

const basePricing: FacilityPricingConfig = {
  hourlyRate: 20,
  dailyRate: null,
  overnightRate: null,
  minBookingMinutes: 30,
  maxBookingMinutes: 10080,
  cancellationFee: 50,
  overstayChargePerHour: 30,
  platformCommissionRate: 0.1,
};

// All test times are plain UTC instants; calculatePriceQuote shifts internally to
// Addis Ababa local (UTC+3) to evaluate the overnight bracket, so a UTC time of X
// corresponds to Addis local time of X+3.
function addisLocal(isoWithoutOffset: string): Date {
  return new Date(`${isoWithoutOffset}+03:00`);
}

describe('calculatePriceQuote - hourly billing', () => {
  it('charges hourlyRate * hours when no daily/overnight rate is configured', () => {
    const quote = calculatePriceQuote(basePricing, addisLocal('2026-01-05T09:00:00'), addisLocal('2026-01-05T12:00:00'));
    expect(quote.strategy).toBe('hourly');
    expect(quote.durationMinutes).toBe(180);
    expect(quote.subtotal).toBe(60); // 3h * 20
    expect(quote.candidates).toEqual({ hourly: 60, daily: null, overnight: null });
  });

  it('prorates partial hours by the minute', () => {
    const quote = calculatePriceQuote(basePricing, addisLocal('2026-01-05T09:00:00'), addisLocal('2026-01-05T09:30:00'));
    expect(quote.subtotal).toBe(10); // 0.5h * 20
  });

  it('computes platformCommission and providerPayout off the subtotal', () => {
    const quote = calculatePriceQuote(basePricing, addisLocal('2026-01-05T09:00:00'), addisLocal('2026-01-05T14:00:00'));
    expect(quote.subtotal).toBe(100); // 5h * 20
    expect(quote.platformCommission).toBe(10); // 10%
    expect(quote.providerPayout).toBe(90);
  });
});

describe('calculatePriceQuote - daily rate', () => {
  const withDaily: FacilityPricingConfig = { ...basePricing, dailyRate: 300 };

  it('picks the daily candidate when it is cheaper than hourly', () => {
    // 30 hours: hourly = 600, daily = ceil(30/24)=2 * 300 = 600 -> tie goes to hourly
    // (daily must be strictly cheaper to win), so use a duration where daily clearly wins.
    const quote = calculatePriceQuote(withDaily, addisLocal('2026-01-05T00:00:00'), addisLocal('2026-01-06T20:00:00'));
    // 44h: hourly = 880, daily = ceil(44/24)=2 * 300 = 600
    expect(quote.strategy).toBe('daily');
    expect(quote.subtotal).toBe(600);
    expect(quote.candidates.daily).toBe(600);
  });

  it('charges a full day-rate unit for any fraction of a day (ceil, not floor)', () => {
    // 25 hours -> 2 day units, even though it's only 1 hour into the second day
    const quote = calculatePriceQuote(withDaily, addisLocal('2026-01-05T00:00:00'), addisLocal('2026-01-06T01:00:00'));
    expect(quote.candidates.daily).toBe(600); // ceil(25/24)=2 * 300
  });

  it('falls back to hourly when daily is not configured, even for long stays', () => {
    const quote = calculatePriceQuote(basePricing, addisLocal('2026-01-05T00:00:00'), addisLocal('2026-01-07T00:00:00'));
    expect(quote.strategy).toBe('hourly');
    expect(quote.candidates.daily).toBeNull();
  });
});

describe('calculatePriceQuote - overnight rate', () => {
  const withOvernight: FacilityPricingConfig = { ...basePricing, overnightRate: 100 };

  it('charges one flat overnightRate for a stay entirely within one overnight bracket', () => {
    // Addis local 21:00 -> 05:00 next day, fully inside the 20:00-06:00 bracket
    const quote = calculatePriceQuote(withOvernight, addisLocal('2026-01-05T21:00:00'), addisLocal('2026-01-06T05:00:00'));
    expect(quote.strategy).toBe('overnight');
    expect(quote.candidates.overnight).toBe(100);
    // hourly would have been 8h * 20 = 160, so overnight (100) correctly wins
    expect(quote.candidates.hourly).toBe(160);
    expect(quote.subtotal).toBe(100);
  });

  it('does not apply the overnight rate for a stay entirely during the day', () => {
    const quote = calculatePriceQuote(withOvernight, addisLocal('2026-01-05T09:00:00'), addisLocal('2026-01-05T15:00:00'));
    expect(quote.candidates.overnight).toBeNull();
    expect(quote.strategy).toBe('hourly');
  });

  it('charges once per overnight bracket touched across a multi-night stay', () => {
    // Addis local Jan 5 21:00 -> Jan 8 05:00: overlaps the Jan5, Jan6, Jan7 brackets = 3
    const quote = calculatePriceQuote(withOvernight, addisLocal('2026-01-05T21:00:00'), addisLocal('2026-01-08T05:00:00'));
    expect(quote.candidates.overnight).toBe(300); // 3 * 100
  });

  it('picks whichever candidate is cheapest when both overnight and hourly apply', () => {
    // A short 21:00-22:00 stay: hourly = 20, overnight = 100 -> hourly should win
    const cheapPricing: FacilityPricingConfig = { ...basePricing, overnightRate: 100 };
    const quote = calculatePriceQuote(cheapPricing, addisLocal('2026-01-05T21:00:00'), addisLocal('2026-01-05T22:00:00'));
    expect(quote.strategy).toBe('hourly');
    expect(quote.subtotal).toBe(20);
  });
});

describe('calculatePriceQuote - validation', () => {
  it('rejects a departure at or before arrival', () => {
    expect(() => calculatePriceQuote(basePricing, addisLocal('2026-01-05T09:00:00'), addisLocal('2026-01-05T09:00:00'))).toThrow(
      PricingValidationError,
    );
  });

  it('rejects a duration shorter than minBookingMinutes', () => {
    expect(() => calculatePriceQuote(basePricing, addisLocal('2026-01-05T09:00:00'), addisLocal('2026-01-05T09:10:00'))).toThrow(
      /at least 30 minutes/,
    );
  });

  it('rejects a duration longer than maxBookingMinutes', () => {
    const tight: FacilityPricingConfig = { ...basePricing, maxBookingMinutes: 60 };
    expect(() => calculatePriceQuote(tight, addisLocal('2026-01-05T09:00:00'), addisLocal('2026-01-05T11:00:00'))).toThrow(
      /not exceed 60 minutes/,
    );
  });
});

describe('getCancellationFee / calculateOverstayCharge', () => {
  it('returns the configured flat cancellation fee', () => {
    expect(getCancellationFee(basePricing)).toBe(50);
  });

  it('charges overstayChargePerHour prorated by the minute', () => {
    expect(calculateOverstayCharge(basePricing, 90)).toBe(45); // 1.5h * 30
  });

  it('returns 0 for a non-positive overstay duration', () => {
    expect(calculateOverstayCharge(basePricing, 0)).toBe(0);
    expect(calculateOverstayCharge(basePricing, -10)).toBe(0);
  });
});

describe('Price Change Request Schema Validation', () => {
  it('accepts a request with just the required rate fields', () => {
    const result = createPriceChangeRequestSchema.safeParse({
      changes: { hourlyRate: 25, overstayChargePerHour: 35 },
    });
    expect(result.success).toBe(true);
  });

  it('accepts an optional justification note', () => {
    const result = createPriceChangeRequestSchema.safeParse({
      changes: { hourlyRate: 25, overstayChargePerHour: 35 },
      note: 'Low season adjustment',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a request missing the required hourlyRate', () => {
    const result = createPriceChangeRequestSchema.safeParse({ changes: { overstayChargePerHour: 35 } });
    expect(result.success).toBe(false);
  });

  it('accepts an APPROVED review with no reason', () => {
    const result = reviewPriceChangeRequestSchema.safeParse({ status: 'APPROVED' });
    expect(result.success).toBe(true);
  });

  it('rejects a REJECTED review with no rejectionReason', () => {
    const result = reviewPriceChangeRequestSchema.safeParse({ status: 'REJECTED' });
    expect(result.success).toBe(false);
  });

  it('accepts a REJECTED review with a rejectionReason', () => {
    const result = reviewPriceChangeRequestSchema.safeParse({ status: 'REJECTED', rejectionReason: 'Too far above market rate' });
    expect(result.success).toBe(true);
  });
});
