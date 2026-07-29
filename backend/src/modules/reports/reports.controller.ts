import { Request, Response, NextFunction } from 'express';
import { Permission, Role } from '@prisma/client';
import { AppError } from '../../lib/errors';
import { toCsv } from '../../lib/csv';
import { hasPermission } from '../../middleware/permission';
import {
  getBookingsRevenueReport,
  getOperatorEarningsReport,
  getOccupancyReport,
  getRatesReport,
  getCashDigitalSplitReport,
  getPopularLocationsReport,
  getDailyReconciliationReport,
  getAttendantShiftReport,
  aggregateDailyFacilityStats,
} from './reports.service';
import { reportQuerySchema, ReportQuery, shiftReportQuerySchema, reconciliationQuerySchema } from './reports.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

function actorFromReq(req: Request): Actor {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

/** Export (CSV) is gated by CAN_EXPORT_DATA on top of whatever role/scope check already let the request through - viewing a report and bulk-exporting it are independently toggleable per CLAUDE.md §5, and most roles (including COMPANY_ADMIN by default) have the former but not the latter. */
async function assertCanExport(actorId: string): Promise<void> {
  if (!(await hasPermission(actorId, Permission.CAN_EXPORT_DATA))) {
    throw new AppError('Missing required permission: CAN_EXPORT_DATA', 403);
  }
}

async function respond(res: Response, rows: Record<string, unknown>[], format: 'json' | 'csv', filenameBase: string, actorId: string) {
  if (format === 'csv') {
    await assertCanExport(actorId);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filenameBase}.csv"`);
    res.send(toCsv(rows));
    return;
  }
  res.json(rows);
}

function makeReportHandler(
  reportFn: (query: ReportQuery, actor: Actor) => Promise<Record<string, unknown>[]>,
  filenameBase: string,
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = reportQuerySchema.parse(req.query);
      const actor = actorFromReq(req);
      const rows = await reportFn(query, actor);
      await respond(res, rows, query.format, filenameBase, actor.id);
    } catch (error) {
      next(error);
    }
  };
}

export const bookingsRevenueHandler = makeReportHandler(getBookingsRevenueReport, 'bookings-revenue');
export const operatorEarningsHandler = makeReportHandler(getOperatorEarningsReport, 'operator-earnings');
export const occupancyHandler = makeReportHandler(getOccupancyReport, 'occupancy');
export const ratesHandler = makeReportHandler(getRatesReport, 'cancellation-noshow-refund-rates');
export const cashDigitalSplitHandler = makeReportHandler(getCashDigitalSplitReport, 'cash-digital-split');
export const popularLocationsHandler = makeReportHandler(getPopularLocationsReport, 'popular-locations');

export async function reconciliationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const query = reconciliationQuerySchema.parse(req.query);
    const actor = actorFromReq(req);
    const report = await getDailyReconciliationReport(req.params.facilityId, query.date ?? new Date(), actor);
    if (query.format === 'csv') {
      await assertCanExport(actor.id);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="reconciliation-${report.date}.csv"`);
      res.send(toCsv(report.transactions));
      return;
    }
    res.json(report);
  } catch (error) {
    next(error);
  }
}

export async function attendantShiftHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const query = shiftReportQuerySchema.parse(req.query);
    const actor = actorFromReq(req);
    const attendantId = req.params.attendantId ?? actor.id;
    const report = await getAttendantShiftReport(attendantId, query.date ?? new Date(), actor);
    if (query.format === 'csv') {
      await assertCanExport(actor.id);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="shift-${report.date}.csv"`);
      res.send(toCsv([report]));
      return;
    }
    res.json(report);
  } catch (error) {
    next(error);
  }
}

export async function triggerAggregationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const targetDate = req.body?.date ? new Date(req.body.date) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const result = await aggregateDailyFacilityStats(targetDate);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
