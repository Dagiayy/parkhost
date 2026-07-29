import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { assertCompanyScope } from '../facilities/facilities.service';
import { ADMIN_DASHBOARD_ROLES } from '../../lib/roles';
import { ReportQuery } from './reports.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

function dayBounds(date: Date): { start: Date; end: Date } {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

interface BookingCounts {
  facilityId: string;
  bookingsCreated: number;
  bookingsConfirmed: number;
  bookingsCancelled: number;
  bookingsNoShow: number;
  bookingsCompleted: number;
}

interface RevenueRow {
  facilityId: string;
  revenueGross: number;
  revenueCash: number;
  revenueDigital: number;
}

interface RefundRow {
  facilityId: string;
  refundsCount: number;
  refundsAmount: number;
}

interface CountRow {
  facilityId: string;
  count: number;
}

interface OccupancyRow {
  facilityId: string;
  occupancyMinutes: number;
}

/**
 * The single place that touches Booking/Payment/ParkingSession/RefundRequest/Incident
 * for reporting purposes - runs once nightly (see lib/queue/scheduler.ts), writing one
 * upserted row per facility into DailyFacilityStats. Every report query below reads only
 * from that table, per the spec's own instruction not to run heavy aggregates against
 * live transactional tables. Idempotent: re-running for the same date recomputes and
 * overwrites, so a retried/failed job run is always safe.
 */
export async function aggregateDailyFacilityStats(targetDate: Date): Promise<{ date: string; facilitiesProcessed: number }> {
  const { start, end } = dayBounds(targetDate);

  const facilities = await prisma.facility.findMany({ select: { id: true, totalCapacity: true } });
  if (facilities.length === 0) {
    return { date: start.toISOString().slice(0, 10), facilitiesProcessed: 0 };
  }

  const bookingCounts = await prisma.$queryRaw<BookingCounts[]>`
    SELECT
      "facilityId",
      COUNT(*) FILTER (WHERE "createdAt" >= ${start} AND "createdAt" < ${end})::int AS "bookingsCreated",
      COUNT(*) FILTER (WHERE "confirmedAt" >= ${start} AND "confirmedAt" < ${end})::int AS "bookingsConfirmed",
      COUNT(*) FILTER (WHERE "cancelledAt" >= ${start} AND "cancelledAt" < ${end})::int AS "bookingsCancelled",
      COUNT(*) FILTER (WHERE "noShowAt" >= ${start} AND "noShowAt" < ${end})::int AS "bookingsNoShow",
      COUNT(*) FILTER (WHERE "checkedOutAt" >= ${start} AND "checkedOutAt" < ${end})::int AS "bookingsCompleted"
    FROM "Booking"
    WHERE
      ("createdAt" >= ${start} AND "createdAt" < ${end})
      OR ("confirmedAt" >= ${start} AND "confirmedAt" < ${end})
      OR ("cancelledAt" >= ${start} AND "cancelledAt" < ${end})
      OR ("noShowAt" >= ${start} AND "noShowAt" < ${end})
      OR ("checkedOutAt" >= ${start} AND "checkedOutAt" < ${end})
    GROUP BY "facilityId"
  `;

  const walkInCounts = await prisma.$queryRaw<CountRow[]>`
    SELECT "facilityId", COUNT(*)::int AS "count"
    FROM "ParkingSession"
    WHERE "bookingId" IS NULL AND "entryTime" >= ${start} AND "entryTime" < ${end}
    GROUP BY "facilityId"
  `;

  // Occupied minutes clipped to the day's boundaries - a session spanning midnight only
  // contributes the portion that actually falls within this date.
  const occupancyRows = await prisma.$queryRaw<OccupancyRow[]>`
    SELECT
      "facilityId",
      SUM(
        EXTRACT(EPOCH FROM (LEAST(COALESCE("exitTime", ${end}), ${end}) - GREATEST("entryTime", ${start}))) / 60
      )::int AS "occupancyMinutes"
    FROM "ParkingSession"
    WHERE "entryTime" < ${end} AND COALESCE("exitTime", ${end}) > ${start}
    GROUP BY "facilityId"
  `;

  const revenueRows = await prisma.$queryRaw<RevenueRow[]>`
    SELECT
      COALESCE(b."facilityId", s."facilityId") AS "facilityId",
      SUM(p.amount)::float AS "revenueGross",
      SUM(CASE WHEN p.method = 'CASH' THEN p.amount ELSE 0 END)::float AS "revenueCash",
      SUM(CASE WHEN p.method IN ('MOBILE_MONEY', 'BANK') THEN p.amount ELSE 0 END)::float AS "revenueDigital"
    FROM "Payment" p
    LEFT JOIN "Booking" b ON b.id = p."bookingId"
    LEFT JOIN "ParkingSession" s ON s.id = p."sessionId"
    WHERE p.status = 'SUCCESSFUL' AND p."createdAt" >= ${start} AND p."createdAt" < ${end}
    GROUP BY COALESCE(b."facilityId", s."facilityId")
  `;

  const refundRows = await prisma.$queryRaw<RefundRow[]>`
    SELECT
      COALESCE(b."facilityId", s."facilityId") AS "facilityId",
      COUNT(*)::int AS "refundsCount",
      SUM(r.amount)::float AS "refundsAmount"
    FROM "RefundRequest" r
    JOIN "Payment" p ON p.id = r."paymentId"
    LEFT JOIN "Booking" b ON b.id = p."bookingId"
    LEFT JOIN "ParkingSession" s ON s.id = p."sessionId"
    WHERE r.status = 'APPROVED' AND r."reviewedAt" >= ${start} AND r."reviewedAt" < ${end}
    GROUP BY COALESCE(b."facilityId", s."facilityId")
  `;

  const incidentCounts = await prisma.$queryRaw<CountRow[]>`
    SELECT "facilityId", COUNT(*)::int AS "count"
    FROM "Incident"
    WHERE "createdAt" >= ${start} AND "createdAt" < ${end}
    GROUP BY "facilityId"
  `;

  const byFacility = new Map(facilities.map((f) => [f.id, f]));
  const bookingsByFacility = new Map(bookingCounts.map((r) => [r.facilityId, r]));
  const walkInsByFacility = new Map(walkInCounts.map((r) => [r.facilityId, r.count]));
  const occupancyByFacility = new Map(occupancyRows.map((r) => [r.facilityId, r.occupancyMinutes]));
  const revenueByFacility = new Map(revenueRows.map((r) => [r.facilityId, r]));
  const refundsByFacility = new Map(refundRows.map((r) => [r.facilityId, r]));
  const incidentsByFacility = new Map(incidentCounts.map((r) => [r.facilityId, r.count]));

  for (const [facilityId, facility] of byFacility) {
    const b = bookingsByFacility.get(facilityId);
    const rev = revenueByFacility.get(facilityId);
    const ref = refundsByFacility.get(facilityId);

    await prisma.dailyFacilityStats.upsert({
      where: { facilityId_date: { facilityId, date: start } },
      create: {
        facilityId,
        date: start,
        bookingsCreated: b?.bookingsCreated ?? 0,
        bookingsConfirmed: b?.bookingsConfirmed ?? 0,
        bookingsCancelled: b?.bookingsCancelled ?? 0,
        bookingsNoShow: b?.bookingsNoShow ?? 0,
        bookingsCompleted: b?.bookingsCompleted ?? 0,
        walkIns: walkInsByFacility.get(facilityId) ?? 0,
        revenueGross: new Prisma.Decimal(rev?.revenueGross ?? 0),
        revenueCash: new Prisma.Decimal(rev?.revenueCash ?? 0),
        revenueDigital: new Prisma.Decimal(rev?.revenueDigital ?? 0),
        refundsAmount: new Prisma.Decimal(ref?.refundsAmount ?? 0),
        refundsCount: ref?.refundsCount ?? 0,
        occupancyMinutes: occupancyByFacility.get(facilityId) ?? 0,
        totalCapacitySnapshot: facility.totalCapacity,
        incidentsCount: incidentsByFacility.get(facilityId) ?? 0,
      },
      update: {
        bookingsCreated: b?.bookingsCreated ?? 0,
        bookingsConfirmed: b?.bookingsConfirmed ?? 0,
        bookingsCancelled: b?.bookingsCancelled ?? 0,
        bookingsNoShow: b?.bookingsNoShow ?? 0,
        bookingsCompleted: b?.bookingsCompleted ?? 0,
        walkIns: walkInsByFacility.get(facilityId) ?? 0,
        revenueGross: new Prisma.Decimal(rev?.revenueGross ?? 0),
        revenueCash: new Prisma.Decimal(rev?.revenueCash ?? 0),
        revenueDigital: new Prisma.Decimal(rev?.revenueDigital ?? 0),
        refundsAmount: new Prisma.Decimal(ref?.refundsAmount ?? 0),
        refundsCount: ref?.refundsCount ?? 0,
        occupancyMinutes: occupancyByFacility.get(facilityId) ?? 0,
        totalCapacitySnapshot: facility.totalCapacity,
        incidentsCount: incidentsByFacility.get(facilityId) ?? 0,
      },
    });
  }

  logger.info({ date: start.toISOString().slice(0, 10), facilitiesProcessed: byFacility.size }, 'daily-stats-aggregation: completed');
  return { date: start.toISOString().slice(0, 10), facilitiesProcessed: byFacility.size };
}

// ---------------------------------------------------------------------------
// Query-side: every function below reads DailyFacilityStats only (never the live
// transactional tables), except the two explicitly-live reports at the bottom
// (reconciliation, attendant shift) - both are bounded to "one day, one facility/actor",
// not the facility-wide/multi-day case the spec says to pre-aggregate.
// ---------------------------------------------------------------------------

/** Defaults to the trailing 30 days ending yesterday - today is never included since it isn't aggregated until tonight's job run. */
function resolveDateRange(query: { startDate?: Date; endDate?: Date }): { start: Date; end: Date } {
  const end = query.endDate ? dayBounds(query.endDate).end : dayBounds(new Date(Date.now() - 24 * 60 * 60 * 1000)).end;
  const start = query.startDate ? dayBounds(query.startDate).start : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
  if (start >= end) {
    throw new AppError('startDate must be before endDate', 400);
  }
  return { start, end };
}

/** Every Admin Dashboard role (SUPER_ADMIN and the five Phase 13 roles admitted to /reports/*) gets every facility, or just one if facilityId narrows it; COMPANY_ADMIN is always confined to their own company's facilities, whether or not they passed a facilityId - passing someone else's facilityId throws rather than silently widening scope. */
async function resolveScopedFacilityIds(actor: Actor, facilityId?: string): Promise<string[] | undefined> {
  if (facilityId) {
    const facility = await prisma.facility.findUnique({ where: { id: facilityId }, select: { companyId: true, providerId: true } });
    if (!facility) throw new AppError('Facility not found', 404);
    assertCompanyScope(facility, actor);
    return [facilityId];
  }
  if ((ADMIN_DASHBOARD_ROLES as readonly Role[]).includes(actor.role)) return undefined;
  if (!actor.companyId) return [];
  const facilities = await prisma.facility.findMany({ where: { companyId: actor.companyId }, select: { id: true } });
  return facilities.map((f) => f.id);
}

function toNum(d: Prisma.Decimal | number): number {
  return typeof d === 'number' ? d : d.toNumber();
}

/** "Bookings/revenue by date & facility" - the rawest report, one row per (facility, date) in range. */
export async function getBookingsRevenueReport(query: ReportQuery, actor: Actor) {
  const { start, end } = resolveDateRange(query);
  const facilityIds = await resolveScopedFacilityIds(actor, query.facilityId);

  const rows = await prisma.dailyFacilityStats.findMany({
    where: { date: { gte: start, lt: end }, ...(facilityIds ? { facilityId: { in: facilityIds } } : {}) },
    include: { facility: { select: { name: true, city: true } } },
    orderBy: [{ date: 'asc' }, { facilityId: 'asc' }],
  });

  return rows.map((r) => ({
    date: r.date.toISOString().slice(0, 10),
    facilityId: r.facilityId,
    facilityName: r.facility.name,
    city: r.facility.city,
    bookingsCreated: r.bookingsCreated,
    bookingsConfirmed: r.bookingsConfirmed,
    bookingsCancelled: r.bookingsCancelled,
    bookingsNoShow: r.bookingsNoShow,
    bookingsCompleted: r.bookingsCompleted,
    walkIns: r.walkIns,
    revenueGross: toNum(r.revenueGross),
    revenueCash: toNum(r.revenueCash),
    revenueDigital: toNum(r.revenueDigital),
  }));
}

/** Per-company gross revenue, platform commission, and net payable over the range - the report-view equivalent of settlement calculation, without creating Settlement rows. */
export async function getOperatorEarningsReport(query: ReportQuery, actor: Actor) {
  const { start, end } = resolveDateRange(query);
  const facilityIds = await resolveScopedFacilityIds(actor, query.facilityId);

  const stats = await prisma.dailyFacilityStats.findMany({
    where: { date: { gte: start, lt: end }, ...(facilityIds ? { facilityId: { in: facilityIds } } : {}) },
    include: { facility: { select: { companyId: true } } },
  });

  const byCompany = new Map<string, { grossAmount: number }>();
  for (const row of stats) {
    const companyId = row.facility.companyId;
    if (!companyId) continue;
    const entry = byCompany.get(companyId) ?? { grossAmount: 0 };
    entry.grossAmount += toNum(row.revenueGross);
    byCompany.set(companyId, entry);
  }

  const companies = await prisma.company.findMany({
    where: { id: { in: [...byCompany.keys()] } },
    select: { id: true, name: true, commissionRate: true },
  });

  return companies.map((c) => {
    const grossAmount = byCompany.get(c.id)?.grossAmount ?? 0;
    const commissionAmount = grossAmount * toNum(c.commissionRate);
    return {
      companyId: c.id,
      companyName: c.name,
      commissionRate: toNum(c.commissionRate),
      grossAmount,
      commissionAmount,
      netPayable: grossAmount - commissionAmount,
    };
  });
}

/** Occupancy rate = summed occupied-minutes / summed (capacity-at-the-time x minutes-in-day), per facility over the range. */
export async function getOccupancyReport(query: ReportQuery, actor: Actor) {
  const { start, end } = resolveDateRange(query);
  const facilityIds = await resolveScopedFacilityIds(actor, query.facilityId);

  const rows = await prisma.dailyFacilityStats.groupBy({
    by: ['facilityId'],
    where: { date: { gte: start, lt: end }, ...(facilityIds ? { facilityId: { in: facilityIds } } : {}) },
    _sum: { occupancyMinutes: true, totalCapacitySnapshot: true },
  });

  const facilities = await prisma.facility.findMany({ where: { id: { in: rows.map((r) => r.facilityId) } }, select: { id: true, name: true, city: true } });
  const facilityById = new Map(facilities.map((f) => [f.id, f]));

  return rows.map((r) => {
    const occupancyMinutes = r._sum.occupancyMinutes ?? 0;
    // Capacity-minutes available = sum-of-daily-capacity-snapshots x 1440 (each summed
    // snapshot already represents one day's worth of capacity, so multiplying the sum
    // once by minutes-per-day gives total facility-minutes across every day in range).
    const capacityMinutes = (r._sum.totalCapacitySnapshot ?? 0) * 24 * 60;
    const facility = facilityById.get(r.facilityId);
    return {
      facilityId: r.facilityId,
      facilityName: facility?.name ?? 'Unknown',
      city: facility?.city ?? null,
      occupancyMinutes,
      capacityMinutes,
      occupancyRate: capacityMinutes > 0 ? occupancyMinutes / capacityMinutes : 0,
    };
  });
}

/**
 * Cancellation/no-show/refund rates, per facility over the range. Denominators are
 * chosen for what each rate is actually answering: cancellation is "of bookings made,
 * how many were cancelled" (created); no-show is "of bookings that got as far as being
 * confirmed, how many were never claimed" (confirmed - a cancelled booking was never
 * going to show up either way, so créated would understate the real no-show behavior);
 * refund is "of completed stays, how many needed a refund" (completed).
 */
export async function getRatesReport(query: ReportQuery, actor: Actor) {
  const { start, end } = resolveDateRange(query);
  const facilityIds = await resolveScopedFacilityIds(actor, query.facilityId);

  const rows = await prisma.dailyFacilityStats.groupBy({
    by: ['facilityId'],
    where: { date: { gte: start, lt: end }, ...(facilityIds ? { facilityId: { in: facilityIds } } : {}) },
    _sum: {
      bookingsCreated: true,
      bookingsConfirmed: true,
      bookingsCancelled: true,
      bookingsNoShow: true,
      bookingsCompleted: true,
      refundsCount: true,
    },
  });

  const facilities = await prisma.facility.findMany({ where: { id: { in: rows.map((r) => r.facilityId) } }, select: { id: true, name: true } });
  const facilityById = new Map(facilities.map((f) => [f.id, f]));

  return rows.map((r) => {
    const created = r._sum.bookingsCreated ?? 0;
    const confirmed = r._sum.bookingsConfirmed ?? 0;
    const cancelled = r._sum.bookingsCancelled ?? 0;
    const noShow = r._sum.bookingsNoShow ?? 0;
    const completed = r._sum.bookingsCompleted ?? 0;
    const refunds = r._sum.refundsCount ?? 0;
    return {
      facilityId: r.facilityId,
      facilityName: facilityById.get(r.facilityId)?.name ?? 'Unknown',
      bookingsCreated: created,
      bookingsCancelled: cancelled,
      bookingsNoShow: noShow,
      bookingsCompleted: completed,
      refundsCount: refunds,
      cancellationRate: created > 0 ? cancelled / created : 0,
      noShowRate: confirmed > 0 ? noShow / confirmed : 0,
      refundRate: completed > 0 ? refunds / completed : 0,
    };
  });
}

export async function getCashDigitalSplitReport(query: ReportQuery, actor: Actor) {
  const { start, end } = resolveDateRange(query);
  const facilityIds = await resolveScopedFacilityIds(actor, query.facilityId);

  const rows = await prisma.dailyFacilityStats.groupBy({
    by: ['facilityId'],
    where: { date: { gte: start, lt: end }, ...(facilityIds ? { facilityId: { in: facilityIds } } : {}) },
    _sum: { revenueCash: true, revenueDigital: true },
  });

  const facilities = await prisma.facility.findMany({ where: { id: { in: rows.map((r) => r.facilityId) } }, select: { id: true, name: true } });
  const facilityById = new Map(facilities.map((f) => [f.id, f]));

  return rows.map((r) => {
    const cash = toNum(r._sum.revenueCash ?? 0);
    const digital = toNum(r._sum.revenueDigital ?? 0);
    const total = cash + digital;
    return {
      facilityId: r.facilityId,
      facilityName: facilityById.get(r.facilityId)?.name ?? 'Unknown',
      revenueCash: cash,
      revenueDigital: digital,
      cashSharePct: total > 0 ? (cash / total) * 100 : 0,
      digitalSharePct: total > 0 ? (digital / total) * 100 : 0,
    };
  });
}

/** Facilities ranked by completed bookings over the range - "most popular locations." */
export async function getPopularLocationsReport(query: ReportQuery, actor: Actor) {
  const { start, end } = resolveDateRange(query);
  const facilityIds = await resolveScopedFacilityIds(actor, query.facilityId);

  const rows = await prisma.dailyFacilityStats.groupBy({
    by: ['facilityId'],
    where: { date: { gte: start, lt: end }, ...(facilityIds ? { facilityId: { in: facilityIds } } : {}) },
    _sum: { bookingsCreated: true, bookingsCompleted: true, walkIns: true },
  });

  const facilities = await prisma.facility.findMany({ where: { id: { in: rows.map((r) => r.facilityId) } }, select: { id: true, name: true, city: true } });
  const facilityById = new Map(facilities.map((f) => [f.id, f]));

  return rows
    .map((r) => ({
      facilityId: r.facilityId,
      facilityName: facilityById.get(r.facilityId)?.name ?? 'Unknown',
      city: facilityById.get(r.facilityId)?.city ?? null,
      bookingsCreated: r._sum.bookingsCreated ?? 0,
      bookingsCompleted: r._sum.bookingsCompleted ?? 0,
      walkIns: r._sum.walkIns ?? 0,
    }))
    .sort((a, b) => b.bookingsCompleted - a.bookingsCompleted);
}

// ---------------------------------------------------------------------------
// Live reports - bounded to one day and one facility/actor, so querying the
// transactional tables directly is fine; these aren't the "facility-wide/multi-day"
// case the spec says to pre-aggregate, and a manager checking today's cash needs
// today's actual numbers, not last night's snapshot.
// ---------------------------------------------------------------------------

/**
 * "Daily reconciliation (cash collected vs expected)": what's actually buildable today
 * without a shift/till-declaration feature (which doesn't exist - see the standalone
 * POST /payments/cash endpoint's cash amount is attendant-entered with no independent
 * system-computed figure to compare against for that path). This report is the honest
 * half of that: cash actually collected and recorded, broken down by attendant and by
 * transaction, for a manager to review against their own knowledge of the shift.
 */
export async function getDailyReconciliationReport(facilityId: string, date: Date, actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, select: { id: true, name: true, companyId: true, providerId: true } });
  if (!facility) throw new AppError('Facility not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const { start, end } = dayBounds(date);

  const payments = await prisma.payment.findMany({
    where: {
      method: 'CASH',
      status: 'SUCCESSFUL',
      createdAt: { gte: start, lt: end },
      OR: [{ booking: { facilityId } }, { session: { facilityId } }],
    },
    include: {
      recordedBy: { select: { id: true, name: true } },
      booking: { select: { bookingNumber: true } },
      session: { select: { plateNumber: true } },
    },
    orderBy: { createdAt: 'asc' },
  });

  const byAttendant = new Map<string, { attendantId: string; attendantName: string; total: number; count: number }>();
  for (const p of payments) {
    const key = p.recordedById ?? 'unknown';
    const entry = byAttendant.get(key) ?? { attendantId: key, attendantName: p.recordedBy?.name ?? 'Unknown', total: 0, count: 0 };
    entry.total += toNum(p.amount);
    entry.count += 1;
    byAttendant.set(key, entry);
  }

  return {
    facilityId,
    facilityName: facility.name,
    date: start.toISOString().slice(0, 10),
    totalCashCollected: payments.reduce((sum, p) => sum + toNum(p.amount), 0),
    transactionCount: payments.length,
    byAttendant: [...byAttendant.values()],
    transactions: payments.map((p) => ({
      paymentId: p.id,
      time: p.createdAt.toISOString(),
      amount: toNum(p.amount),
      recordedBy: p.recordedBy?.name ?? 'Unknown',
      reference: p.booking?.bookingNumber ?? p.session?.plateNumber ?? null,
    })),
  };
}

async function assertCanViewAttendantReport(targetAttendantId: string, actor: Actor): Promise<void> {
  if (actor.id === targetAttendantId) return;
  if (actor.role === Role.SUPER_ADMIN || actor.role === Role.OPS_ADMIN) return;
  if (actor.role === Role.COMPANY_ADMIN) {
    const target = await prisma.user.findUnique({ where: { id: targetAttendantId }, select: { companyId: true, role: true } });
    if (target?.role === Role.ONFIELD_ATTENDANT && target.companyId === actor.companyId) return;
  }
  throw new AppError('Unauthorized to view this attendant\'s shift report', 403);
}

/**
 * "Today's entries/exits, cash collected, incidents reported, shift summary." "Exits" is
 * approximated as sessions *this attendant opened* that also closed today -
 * ParkingSession has no separate "closed by" column (only the opening attendantId), so a
 * session opened by one attendant and closed by another on a later shift isn't
 * attributable to whoever actually closed it. Adding that would be new schema/business
 * logic, out of scope for a read-only reporting phase.
 */
export async function getAttendantShiftReport(attendantId: string, date: Date, actor: Actor) {
  await assertCanViewAttendantReport(attendantId, actor);

  const attendant = await prisma.user.findUnique({ where: { id: attendantId }, select: { id: true, name: true, role: true } });
  if (!attendant || attendant.role !== Role.ONFIELD_ATTENDANT) {
    throw new AppError('Attendant not found', 404);
  }

  const { start, end } = dayBounds(date);

  const [entries, exits, cashPayments, incidents] = await Promise.all([
    prisma.parkingSession.count({ where: { attendantId, entryTime: { gte: start, lt: end } } }),
    prisma.parkingSession.count({ where: { attendantId, exitTime: { gte: start, lt: end } } }),
    prisma.payment.findMany({
      where: { recordedById: attendantId, method: 'CASH', status: 'SUCCESSFUL', createdAt: { gte: start, lt: end } },
      select: { amount: true },
    }),
    prisma.incident.count({ where: { reporterId: attendantId, createdAt: { gte: start, lt: end } } }),
  ]);

  return {
    attendantId,
    attendantName: attendant.name,
    date: start.toISOString().slice(0, 10),
    entries,
    exits,
    cashCollected: cashPayments.reduce((sum, p) => sum + toNum(p.amount), 0),
    cashTransactionCount: cashPayments.length,
    incidentsReported: incidents,
  };
}
