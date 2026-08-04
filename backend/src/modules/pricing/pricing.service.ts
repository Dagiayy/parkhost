import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { assertCompanyScope } from '../facilities/facilities.service';
import { UpsertFacilityPricingInput } from './pricing.schemas';

/** A bad request against the pricing engine itself (bad duration, no config yet) - distinct from AppError only in name, for callers that want to catch pricing failures specifically. */
export class PricingValidationError extends AppError {
  constructor(message: string, status = 400) {
    super(message, status);
    this.name = 'PricingValidationError';
  }
}

export interface FacilityPricingConfig {
  hourlyRate: number;
  dailyRate: number | null;
  overnightRate: number | null;
  minBookingMinutes: number;
  maxBookingMinutes: number;
  cancellationFee: number;
  overstayChargePerHour: number;
  platformCommissionRate: number;
}

export interface PriceQuote {
  durationMinutes: number;
  /** Which rate produced the charged subtotal - always the cheapest applicable candidate. */
  strategy: 'hourly' | 'daily' | 'overnight';
  subtotal: number;
  platformCommission: number;
  providerPayout: number;
  /** Every candidate considered, null where that rate isn't configured or doesn't apply - useful for showing "you saved X" in the UI. */
  candidates: {
    hourly: number;
    daily: number | null;
    overnight: number | null;
  };
}

// Africa/Addis_Ababa is a fixed UTC+3 with no DST - same trick as
// facilities.service.ts's buildOpenNowCondition, so "local" day/hour arithmetic can use
// plain UTC getters/setters on a shifted Date instead of a timezone database lookup.
const ADDIS_ABABA_UTC_OFFSET_MS = 3 * 60 * 60 * 1000;
// The overnight bracket every FacilityPricing.overnightRate is priced against: 20:00 one
// day through 06:00 the next, in Addis Ababa local time. Not configurable per facility
// for MVP - see FacilityPricing's schema comment.
const OVERNIGHT_START_HOUR = 20;
const OVERNIGHT_END_HOUR = 6;
const MINUTES_PER_DAY = 24 * 60;
// Bounds the day-by-day scan in countOvernightBracketsOverlapped - generously above any
// realistic booking (maxBookingMinutes defaults to 7 days / FacilityPricing's own cap),
// just a hard stop so a pathological input can never loop unbounded.
const OVERNIGHT_SCAN_SAFETY_LIMIT_DAYS = 400;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function toAddisLocal(date: Date): Date {
  return new Date(date.getTime() + ADDIS_ABABA_UTC_OFFSET_MS);
}

/**
 * How many distinct overnight brackets (20:00-06:00 Addis local, one per calendar day)
 * the [arrival, departure) window overlaps at all, even partially. A 9pm-7am booking
 * overlaps exactly one; a 3-night stay overlaps three. Scans day by day rather than
 * computing this in closed form - the bracket set is small and irregular enough (each
 * one starts on a different calendar day) that a bounded loop is far easier to verify
 * correct than a formula, and this is never a hot path.
 */
function countOvernightBracketsOverlapped(arrivalAt: Date, departureAt: Date): number {
  const arrivalLocal = toAddisLocal(arrivalAt);
  const departureLocal = toAddisLocal(departureAt);

  // Start one calendar day before arrival's local date - a bracket that began the
  // previous evening at 20:00 can still be open into arrival's early morning.
  const cursor = new Date(
    Date.UTC(arrivalLocal.getUTCFullYear(), arrivalLocal.getUTCMonth(), arrivalLocal.getUTCDate() - 1),
  );

  let count = 0;
  for (let i = 0; i < OVERNIGHT_SCAN_SAFETY_LIMIT_DAYS && cursor.getTime() < departureLocal.getTime(); i++) {
    const bracketStart = new Date(cursor.getTime() + OVERNIGHT_START_HOUR * 60 * 60 * 1000);
    const bracketEnd = new Date(cursor.getTime() + (24 + OVERNIGHT_END_HOUR) * 60 * 60 * 1000);
    if (bracketStart.getTime() < departureLocal.getTime() && bracketEnd.getTime() > arrivalLocal.getTime()) {
      count++;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return count;
}

/**
 * The isolated, pure pricing function (Phase 5's core deliverable) - no DB access, no
 * side effects, safe to call from booking creation, walk-in checkout, and overstay
 * settlement alike once those exist. Every rate the facility has configured is priced
 * as an independent candidate; the cheapest one wins (a driver never pays more than
 * plain hourly billing would have cost). dailyRate is charged in whole-day units
 * (ceil, since a fraction of a day still consumes a full day-rate slot); overnightRate
 * is charged once per overnight bracket the stay touches (see
 * countOvernightBracketsOverlapped) - both are flat rates, not blended per-hour with
 * hourlyRate within a single booking, which keeps this function's behavior easy to
 * state and test even though it means a multi-day stay without a dailyRate configured
 * bills every hour (including overnight ones covered by overnightRate as a separate,
 * competing candidate) at the plain hourly rate.
 */
export function calculatePriceQuote(pricing: FacilityPricingConfig, arrivalAt: Date, departureAt: Date): PriceQuote {
  const durationMs = departureAt.getTime() - arrivalAt.getTime();
  if (durationMs <= 0) {
    throw new PricingValidationError('departureAt must be after arrivalAt');
  }

  const durationMinutes = durationMs / 60000;
  if (durationMinutes < pricing.minBookingMinutes) {
    throw new PricingValidationError(`Booking duration must be at least ${pricing.minBookingMinutes} minutes`);
  }
  if (durationMinutes > pricing.maxBookingMinutes) {
    throw new PricingValidationError(`Booking duration must not exceed ${pricing.maxBookingMinutes} minutes`);
  }

  const hourlyCandidate = round2(pricing.hourlyRate * (durationMinutes / 60));

  const dailyCandidate =
    pricing.dailyRate !== null ? round2(pricing.dailyRate * Math.ceil(durationMinutes / MINUTES_PER_DAY)) : null;

  let overnightCandidate: number | null = null;
  if (pricing.overnightRate !== null) {
    const overnightCount = countOvernightBracketsOverlapped(arrivalAt, departureAt);
    if (overnightCount > 0) {
      overnightCandidate = round2(pricing.overnightRate * overnightCount);
    }
  }

  let strategy: PriceQuote['strategy'] = 'hourly';
  let subtotal = hourlyCandidate;
  if (dailyCandidate !== null && dailyCandidate < subtotal) {
    strategy = 'daily';
    subtotal = dailyCandidate;
  }
  if (overnightCandidate !== null && overnightCandidate < subtotal) {
    strategy = 'overnight';
    subtotal = overnightCandidate;
  }

  const platformCommission = round2(subtotal * pricing.platformCommissionRate);
  const providerPayout = round2(subtotal - platformCommission);

  return {
    durationMinutes,
    strategy,
    subtotal,
    platformCommission,
    providerPayout,
    candidates: { hourly: hourlyCandidate, daily: dailyCandidate, overnight: overnightCandidate },
  };
}

/** Flat fee for MVP - no percentage-of-booking proration yet (CLAUDE.md Rule #9's refund-approval threshold is a separate, later concern once a real Booking/Refund model exists). */
export function getCancellationFee(pricing: Pick<FacilityPricingConfig, 'cancellationFee'>): number {
  return pricing.cancellationFee;
}

/** Same per-hour-billing shape as the hourly candidate above, applied to however long a vehicle stayed past its booked departure. */
export function calculateOverstayCharge(
  pricing: Pick<FacilityPricingConfig, 'overstayChargePerHour'>,
  overstayMinutes: number,
): number {
  if (overstayMinutes <= 0) return 0;
  return round2(pricing.overstayChargePerHour * (overstayMinutes / 60));
}

function numberOrNull(value: unknown): number | null {
  return value === null ? null : Number(value);
}

function toPricingConfig(row: {
  hourlyRate: unknown;
  dailyRate: unknown;
  overnightRate: unknown;
  minBookingMinutes: number;
  maxBookingMinutes: number;
  cancellationFee: unknown;
  overstayChargePerHour: unknown;
  platformCommissionRate: unknown;
}): FacilityPricingConfig {
  return {
    hourlyRate: Number(row.hourlyRate),
    dailyRate: numberOrNull(row.dailyRate),
    overnightRate: numberOrNull(row.overnightRate),
    minBookingMinutes: row.minBookingMinutes,
    maxBookingMinutes: row.maxBookingMinutes,
    cancellationFee: Number(row.cancellationFee),
    overstayChargePerHour: Number(row.overstayChargePerHour),
    platformCommissionRate: Number(row.platformCommissionRate),
  };
}

async function getFacilityPricingRowOrThrow(facilityId: string) {
  const pricing = await prisma.facilityPricing.findUnique({ where: { facilityId } });
  if (!pricing) {
    throw new AppError('This facility has no pricing configured yet', 404);
  }
  return pricing;
}

export async function getFacilityPricing(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  assertCompanyScope(facility, actor);
  return getFacilityPricingRowOrThrow(facilityId);
}

// Defaults applied only when creating a facility's pricing row for the first time and
// the caller didn't specify a value - never used to fill a gap on an update (see
// upsertFacilityPricing's merge logic below).
const PRICING_DEFAULTS = {
  minBookingMinutes: 30,
  maxBookingMinutes: 10080,
  cancellationFee: 0,
  platformCommissionRate: 0.1,
};

/**
 * Partial-patch onto a 1:1 resource - the only write path onto FacilityPricing, gated by
 * CAN_CHANGE_PRICES at the route level (facilities.routes.ts), never CAN_EDIT_FACILITY.
 * CLAUDE.md Rule #4: managers may request a price change but the actual write goes
 * through admin approval - this endpoint *is* that approval action, not a self-service
 * manager control. There's no separate request/approve two-step workflow yet (audit.ts's
 * 'price.change' vocabulary entry was reserved for exactly this, still dormant until now).
 *
 * Every field the caller omits keeps its current value from the existing row (or falls
 * back to PRICING_DEFAULTS only if there's no existing row yet) - never reset to a
 * schema default, which would silently wipe out an unrelated field on every edit.
 */
export async function upsertFacilityPricing(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  data: UpsertFacilityPricingInput,
  req: Request,
) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }

  const before = await prisma.facilityPricing.findUnique({ where: { facilityId } });

  const merged = {
    hourlyRate: data.hourlyRate,
    dailyRate: data.dailyRate !== undefined ? data.dailyRate : before ? numberOrNull(before.dailyRate) : null,
    overnightRate: data.overnightRate !== undefined ? data.overnightRate : before ? numberOrNull(before.overnightRate) : null,
    minBookingMinutes: data.minBookingMinutes ?? before?.minBookingMinutes ?? PRICING_DEFAULTS.minBookingMinutes,
    maxBookingMinutes: data.maxBookingMinutes ?? before?.maxBookingMinutes ?? PRICING_DEFAULTS.maxBookingMinutes,
    cancellationFee: data.cancellationFee ?? (before ? Number(before.cancellationFee) : PRICING_DEFAULTS.cancellationFee),
    overstayChargePerHour: data.overstayChargePerHour,
    platformCommissionRate:
      data.platformCommissionRate ?? (before ? Number(before.platformCommissionRate) : PRICING_DEFAULTS.platformCommissionRate),
  };

  if (merged.maxBookingMinutes < merged.minBookingMinutes) {
    throw new AppError('maxBookingMinutes must be greater than or equal to minBookingMinutes', 400);
  }

  const updated = await prisma.facilityPricing.upsert({
    where: { facilityId },
    create: { facilityId, ...merged },
    update: { ...merged },
  });

  await AuditLogger.record({
    actor,
    action: 'price.change',
    entityType: 'Facility',
    entityId: facilityId,
    companyId: facility.companyId,
    // Widened to every field this endpoint can actually change (was missing
    // cancellationFee/overstayChargePerHour/min-maxBookingMinutes) - Rule #3 says every
    // manual change gets logged, and a partial capture meant those four fields' history
    // was silently unrecoverable even though the write itself was fully audited.
    beforeState: before
      ? {
          hourlyRate: before.hourlyRate,
          dailyRate: before.dailyRate,
          overnightRate: before.overnightRate,
          cancellationFee: before.cancellationFee,
          overstayChargePerHour: before.overstayChargePerHour,
          minBookingMinutes: before.minBookingMinutes,
          maxBookingMinutes: before.maxBookingMinutes,
          platformCommissionRate: before.platformCommissionRate,
        }
      : null,
    afterState: {
      hourlyRate: updated.hourlyRate,
      dailyRate: updated.dailyRate,
      overnightRate: updated.overnightRate,
      cancellationFee: updated.cancellationFee,
      overstayChargePerHour: updated.overstayChargePerHour,
      minBookingMinutes: updated.minBookingMinutes,
      maxBookingMinutes: updated.maxBookingMinutes,
      platformCommissionRate: updated.platformCommissionRate,
    },
    req,
  });

  return updated;
}

/** DB-backed wrapper around the pure calculatePriceQuote - loads the facility's configured rates, does the Decimal->number conversion, then delegates. */
export async function getFacilityPriceQuote(facilityId: string, arrivalAt: Date, departureAt: Date): Promise<PriceQuote> {
  const pricing = await getFacilityPricingRowOrThrow(facilityId);
  return calculatePriceQuote(toPricingConfig(pricing), arrivalAt, departureAt);
}
