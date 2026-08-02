import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import {
  getFacilityAttendantsHandler,
  getFacilitySettlementHandler,
  getFacilityUpcomingArrivalsHandler,
  getFacilityBusyPeriodsHandler,
} from './admin-facilities.controller';

export const adminFacilitiesRouter = Router();

const VIEW_ROLES = [Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN, Role.FINANCE_ADMIN];

adminFacilitiesRouter.get('/admin/facilities/:id/attendants', requireAuth, requireRole(...VIEW_ROLES), getFacilityAttendantsHandler);
adminFacilitiesRouter.get('/admin/facilities/:id/settlement', requireAuth, requireRole(...VIEW_ROLES), getFacilitySettlementHandler);
adminFacilitiesRouter.get(
  '/admin/facilities/:id/upcoming-arrivals',
  requireAuth,
  requireRole(...VIEW_ROLES, Role.ONFIELD_ATTENDANT),
  getFacilityUpcomingArrivalsHandler,
);
adminFacilitiesRouter.get('/admin/facilities/:id/busy-periods', requireAuth, requireRole(...VIEW_ROLES), getFacilityBusyPeriodsHandler);
