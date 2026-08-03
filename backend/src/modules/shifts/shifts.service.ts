import { Request } from 'express';
import { Prisma, Role, ShiftStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { assertCompanyScope } from '../facilities/facilities.service';
import { StartShiftInput, EndShiftInput, ListAdminShiftsQuery } from './shifts.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

function toNum(v: unknown): number {
  return v == null ? 0 : Number(v);
}

/** Real cash actually recorded (Payment.method=CASH) for this facility during a time window - the same query shape as reports.service.ts's getDailyReconciliationReport, just windowed to a shift's start/end instead of a calendar day, so shift-close reconciliation compares against real payment records, not a self-reported number alone. */
async function cashCollectedDuring(facilityId: string, attendantId: string, from: Date, to: Date): Promise<number> {
  const payments = await prisma.payment.findMany({
    where: {
      method: 'CASH',
      status: 'SUCCESSFUL',
      recordedById: attendantId,
      createdAt: { gte: from, lt: to },
      OR: [{ booking: { facilityId } }, { session: { facilityId } }],
    },
    select: { amount: true },
  });
  return payments.reduce((sum, p) => sum + toNum(p.amount), 0);
}

export async function startShift(attendantId: string, input: StartShiftInput, req?: Request) {
  const facility = await prisma.facility.findUnique({ where: { id: input.facilityId }, select: { id: true, name: true, companyId: true } });
  if (!facility) throw new AppError('Facility not found', 404);

  const existingActive = await prisma.shift.findFirst({ where: { attendantId, status: ShiftStatus.ACTIVE } });
  if (existingActive) {
    throw new AppError('You already have an active shift open - end it before starting a new one', 409);
  }

  const shift = await prisma.shift.create({
    data: {
      facilityId: input.facilityId,
      attendantId,
      openingCashBalance: input.openingCashBalance,
      status: ShiftStatus.ACTIVE,
    },
    include: { facility: { select: { id: true, name: true } }, attendant: { select: { id: true, name: true } } },
  });

  await AuditLogger.record({
    actor: { id: attendantId, role: Role.ONFIELD_ATTENDANT },
    action: 'shift.start',
    entityType: 'Shift',
    entityId: shift.id,
    companyId: facility.companyId,
    afterState: { facilityId: input.facilityId, openingCashBalance: input.openingCashBalance },
    req,
  });

  return shift;
}

async function getShiftOrThrow(shiftId: string) {
  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    include: { facility: { select: { id: true, name: true, companyId: true, providerId: true } } },
  });
  if (!shift) throw new AppError('Shift not found', 404);
  return shift;
}

export async function endShift(shiftId: string, actor: Actor, input: EndShiftInput, req?: Request) {
  const shift = await getShiftOrThrow(shiftId);

  if (shift.status === ShiftStatus.CLOSED) {
    throw new AppError('This shift is already closed', 409);
  }
  // Attendant can only end their own shift; a manager/admin can force-close one (e.g. the
  // attendant forgot to clock out) but that's the only other allowed actor.
  if (actor.role === Role.ONFIELD_ATTENDANT && actor.id !== shift.attendantId) {
    throw new AppError('You can only end your own shift', 403);
  }
  if (actor.role !== Role.ONFIELD_ATTENDANT && actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(shift.facility, actor);
  }

  const endedAt = new Date();
  const cashCollected = await cashCollectedDuring(shift.facilityId, shift.attendantId, shift.startedAt, endedAt);
  const expectedClosingBalance = toNum(shift.openingCashBalance) + cashCollected;
  const variance = input.closingCashBalance - expectedClosingBalance;

  const updated = await prisma.shift.update({
    where: { id: shiftId },
    data: {
      endedAt,
      closingCashBalance: input.closingCashBalance,
      status: ShiftStatus.CLOSED,
    },
    include: { facility: { select: { id: true, name: true } }, attendant: { select: { id: true, name: true } } },
  });

  await AuditLogger.record({
    actor,
    action: 'shift.end',
    entityType: 'Shift',
    entityId: shiftId,
    companyId: shift.facility.companyId,
    afterState: { closingCashBalance: input.closingCashBalance, cashCollected, expectedClosingBalance, variance },
    req,
  });

  return { ...updated, cashCollectedDuringShift: cashCollected, expectedClosingBalance, variance };
}

export async function listFacilityShifts(facilityId: string, actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, select: { id: true, companyId: true, providerId: true } });
  if (!facility) throw new AppError('Facility not found', 404);
  if (actor.role !== Role.SUPER_ADMIN && actor.role !== Role.OPS_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const [active, recent] = await Promise.all([
    prisma.shift.findMany({
      where: { facilityId, status: ShiftStatus.ACTIVE },
      include: { attendant: { select: { id: true, name: true, phone: true } } },
      orderBy: { startedAt: 'desc' },
    }),
    prisma.shift.findMany({
      where: { facilityId, status: ShiftStatus.CLOSED },
      include: { attendant: { select: { id: true, name: true, phone: true } } },
      orderBy: { endedAt: 'desc' },
      take: 20,
    }),
  ]);

  return { active, recent };
}

/**
 * Cash Reconciliation tab (Financial Management page) - platform-wide, unlike
 * listFacilityShifts above. Unlike endShift's one-time computation, this recomputes
 * cashCollectedDuringShift/expectedClosingBalance/variance for every shift on every call
 * rather than reading a stored value (Shift has no such columns - see schema comment) -
 * safe because the underlying Payment rows a shift's cash was collected against are never
 * deleted, so recomputation always reflects the same real ledger. Active shifts get a
 * live estimate against now(), not a final variance (they have no closingCashBalance yet).
 */
export async function listAdminShifts(query: ListAdminShiftsQuery) {
  const { facilityId, status, dateFrom, dateTo, page, pageSize } = query;
  const where: Prisma.ShiftWhereInput = {
    ...(facilityId ? { facilityId } : {}),
    ...(status ? { status } : {}),
    ...(dateFrom || dateTo ? { startedAt: { ...(dateFrom ? { gte: dateFrom } : {}), ...(dateTo ? { lte: dateTo } : {}) } } : {}),
  };

  const [shifts, total] = await prisma.$transaction([
    prisma.shift.findMany({
      where,
      include: {
        facility: { select: { id: true, name: true, companyId: true, company: { select: { id: true, name: true } } } },
        attendant: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { startedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.shift.count({ where }),
  ]);

  const enriched = await Promise.all(
    shifts.map(async (s) => {
      const to = s.endedAt ?? new Date();
      const cashCollectedDuringShift = await cashCollectedDuring(s.facilityId, s.attendantId, s.startedAt, to);
      const expectedClosingBalance = toNum(s.openingCashBalance) + cashCollectedDuringShift;
      const variance = s.closingCashBalance != null ? toNum(s.closingCashBalance) - expectedClosingBalance : null;
      return { ...s, cashCollectedDuringShift, expectedClosingBalance, variance };
    }),
  );

  return { shifts: enriched, total, page, pageSize };
}
