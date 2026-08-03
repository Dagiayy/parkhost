import { Role, BookingStatus, SettlementStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { assertCompanyScope } from './facilities.service';
import { listCompanyAttendants } from '../users/users.service';
import { getOperatorEarningsReport } from '../reports/reports.service';

type Actor = { id: string; role: Role; companyId?: string | null };

async function getFacilityScopedOrThrow(facilityId: string, actor: Actor) {
  const facility = await prisma.facility.findUnique({
    where: { id: facilityId },
    select: { id: true, name: true, companyId: true, providerId: true },
  });
  if (!facility) throw new AppError('Facility not found', 404);
  if (actor.role !== Role.SUPER_ADMIN && actor.role !== Role.OPS_ADMIN) {
    assertCompanyScope(facility, actor);
  }
  return facility;
}

/** The facility's company's attendant roster - attendants are only ever linked to a Company, never a specific Facility, so this is every attendant that company employs, not a facility-exclusive list. Reuses the exact same listCompanyAttendants() the COMPANY_ADMIN-only /provider/attendants route already calls. */
export async function getFacilityAttendants(facilityId: string, actor: Actor) {
  const facility = await getFacilityScopedOrThrow(facilityId, actor);
  if (!facility.companyId) return [];
  return listCompanyAttendants(facility.companyId);
}

/**
 * Settlement is genuinely company-scoped, not facility-scoped (Settlement model has no
 * facilityId) - shown here labeled as such rather than silently implying it's this
 * facility's own number. Also surfaces the *unsettled* current-period figure via the
 * real operator-earnings computation (reports.service.ts), since Settlement rows are
 * never actually created by any code path today - without this, "settlement status"
 * would just always be an empty list with nothing else to show.
 */
export async function getFacilitySettlement(facilityId: string, actor: Actor) {
  const facility = await getFacilityScopedOrThrow(facilityId, actor);
  if (!facility.companyId) {
    return { scope: 'company' as const, settlements: [], currentPeriodEarnings: null };
  }

  const settlements = await prisma.settlement.findMany({
    where: { companyId: facility.companyId },
    orderBy: { periodStart: 'desc' },
    take: 12,
  });

  const now = new Date();
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
  // reports.service.ts reads from DailyFacilityStats, populated once nightly - "current
  // period" here reflects data through yesterday, not this instant.
  const earnings = await getOperatorEarningsReport({ startDate: periodStart, endDate: now, facilityId, format: 'json' }, actor);

  return {
    scope: 'company' as const,
    settlements: settlements.map((s) => ({ ...s, status: s.status === SettlementStatus.SETTLED ? 'SETTLED' : 'PENDING' })),
    currentPeriodEarnings: earnings,
  };
}

/**
 * "Drivers currently navigating with confirmed reservations" - built from real Booking
 * data (CONFIRMED, startTime within the next few hours, not yet checked in), not fake
 * live GPS tracking, which nothing in this platform streams to the backend at all. Real,
 * just a narrower definition than literal live location.
 */
export async function getFacilityUpcomingArrivals(facilityId: string, actor: Actor) {
  await getFacilityScopedOrThrow(facilityId, actor);

  const now = new Date();
  const horizon = new Date(now.getTime() + 3 * 60 * 60 * 1000);

  return prisma.booking.findMany({
    where: {
      facilityId,
      status: BookingStatus.CONFIRMED,
      startTime: { gte: now, lte: horizon },
    },
    select: {
      id: true,
      bookingNumber: true,
      startTime: true,
      endTime: true,
      driver: { select: { id: true, name: true, phone: true } },
      vehicle: { select: { plateNumber: true, vehicleType: true } },
    },
    orderBy: { startTime: 'asc' },
  });
}

/**
 * Real heuristic from this facility's own booking history over the last 90 days, grouped
 * by hour-of-day - not a predictive/ML model (CLAUDE.md explicitly defers "advanced
 * analytics (heatmaps, forecasting)"), and labeled honestly as historical-pattern-based
 * rather than a forecast. Returns average bookings started in each hour bucket.
 */
export async function getFacilityBusyPeriods(facilityId: string, actor: Actor) {
  await getFacilityScopedOrThrow(facilityId, actor);

  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  const rows = await prisma.$queryRaw<{ hour: number; count: bigint }[]>`
    SELECT EXTRACT(HOUR FROM "startTime")::int AS hour, COUNT(*)::bigint AS count
    FROM "Booking"
    WHERE "facilityId" = ${facilityId} AND "createdAt" >= ${since} AND "status" != 'PENDING_PAYMENT'
    GROUP BY hour
    ORDER BY hour ASC
  `;

  const totalDays = 90;
  return {
    basis: 'Historical booking start-time distribution over the last 90 days (not a predictive forecast)',
    byHour: rows.map((r) => ({ hour: r.hour, avgBookingsPerDay: Math.round((Number(r.count) / totalDays) * 100) / 100 })),
  };
}
