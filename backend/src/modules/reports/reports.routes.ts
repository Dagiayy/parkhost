import { Router } from 'express';
import { Role, Permission } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import {
  bookingsRevenueHandler,
  operatorEarningsHandler,
  occupancyHandler,
  ratesHandler,
  cashDigitalSplitHandler,
  popularLocationsHandler,
  reconciliationHandler,
  attendantShiftHandler,
  triggerAggregationHandler,
} from './reports.controller';

export const reportsRouter = Router();

// Financial/operational reports - one route set shared by Admin Dashboard (SUPER_ADMIN,
// and eventually the stubbed Ops/Finance/Reporting roles once Phase 13 grants them
// CAN_VIEW_FINANCIAL_REPORTS) and the Parking Manager App (COMPANY_ADMIN, automatically
// scoped to their own company's facilities inside the service layer - see
// resolveScopedFacilityIds). CAN_VIEW_FINANCIAL_REPORTS isn't in COMPANY_ADMIN's default
// grant set (lib/permissions.ts) - a manager who needs this sees it once a SUPER_ADMIN
// grants it via PATCH /admin/users/:id/permissions, matching CLAUDE.md's "independently
// toggleable, not bundled into a role" permission model.
const REPORT_ROLES = [Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN, Role.FINANCE_ADMIN, Role.REPORTING_ONLY];

reportsRouter.get(
  '/reports/bookings-revenue',
  requireAuth,
  requireRole(...REPORT_ROLES),
  requirePermission(Permission.CAN_VIEW_FINANCIAL_REPORTS),
  bookingsRevenueHandler,
);

reportsRouter.get(
  '/reports/operator-earnings',
  requireAuth,
  requireRole(...REPORT_ROLES),
  requirePermission(Permission.CAN_VIEW_FINANCIAL_REPORTS),
  operatorEarningsHandler,
);

reportsRouter.get(
  '/reports/occupancy',
  requireAuth,
  requireRole(...REPORT_ROLES),
  requirePermission(Permission.CAN_VIEW_FINANCIAL_REPORTS),
  occupancyHandler,
);

reportsRouter.get(
  '/reports/rates',
  requireAuth,
  requireRole(...REPORT_ROLES),
  requirePermission(Permission.CAN_VIEW_FINANCIAL_REPORTS),
  ratesHandler,
);

reportsRouter.get(
  '/reports/cash-digital-split',
  requireAuth,
  requireRole(...REPORT_ROLES),
  requirePermission(Permission.CAN_VIEW_FINANCIAL_REPORTS),
  cashDigitalSplitHandler,
);

reportsRouter.get(
  '/reports/popular-locations',
  requireAuth,
  requireRole(...REPORT_ROLES),
  requirePermission(Permission.CAN_VIEW_FINANCIAL_REPORTS),
  popularLocationsHandler,
);

// Manager-facing daily reconciliation - live query (today's actual cash), not the
// nightly aggregate.
reportsRouter.get(
  '/reports/facilities/:facilityId/reconciliation',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.FINANCE_ADMIN, Role.OPS_ADMIN),
  requirePermission(Permission.CAN_VIEW_FINANCIAL_REPORTS),
  reconciliationHandler,
);

// Attendant's own shift summary - not a "financial report" in the platform sense (their
// own operational day), so no CAN_VIEW_FINANCIAL_REPORTS gate, same as every other
// attendant self-service endpoint in this codebase.
reportsRouter.get('/reports/shift', requireAuth, requireRole(Role.ONFIELD_ATTENDANT), attendantShiftHandler);

// Manager/admin viewing a specific attendant's shift report - company-scoped inside the service.
reportsRouter.get(
  '/reports/attendants/:attendantId/shift',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN),
  attendantShiftHandler,
);

// Manual/backfill trigger for the nightly aggregation - SUPER_ADMIN only, mainly for
// ops/debugging (the real trigger is the scheduled job in lib/queue/scheduler.ts).
reportsRouter.post('/admin/reports/aggregate', requireAuth, requireRole(Role.SUPER_ADMIN), triggerAggregationHandler);
