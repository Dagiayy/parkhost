import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticate } from '../../middleware/auth';
import { requireRole } from '../../middleware/roles';
import { idempotent } from '../../middleware/idempotent';
import {
  createBookingHandler,
  confirmBookingMockHandler,
  cancelBookingHandler,
  getBookingByIdHandler,
  listDriverBookingsHandler,
  listFacilityBookingsHandler,
  listAdminBookingsHandler,
  adminOverrideBookingHandler,
} from './bookings.controller';

export const bookingsRouter = Router();

// Driver routes
bookingsRouter.post(
  '/driver/bookings',
  authenticate,
  requireRole([Role.DRIVER]),
  idempotent(),
  createBookingHandler,
);

bookingsRouter.get(
  '/driver/bookings',
  authenticate,
  requireRole([Role.DRIVER]),
  listDriverBookingsHandler,
);

bookingsRouter.get(
  '/driver/bookings/:id',
  authenticate,
  getBookingByIdHandler,
);

bookingsRouter.post(
  '/driver/bookings/:id/cancel',
  authenticate,
  idempotent(),
  cancelBookingHandler,
);

// Mock confirmation endpoint for Phase 6 dev testing (until Phase 8 payment gateway)
bookingsRouter.post(
  '/bookings/:id/confirm-mock',
  authenticate,
  idempotent(),
  confirmBookingMockHandler,
);

// Facility Manager & Attendant view
bookingsRouter.get(
  '/facilities/:facilityId/bookings',
  authenticate,
  requireRole([
    Role.SUPER_ADMIN,
    Role.OPS_ADMIN,
    Role.COMPANY_ADMIN,
    Role.ONFIELD_ATTENDANT,
  ]),
  listFacilityBookingsHandler,
);

// Super Admin platform routes
bookingsRouter.get(
  '/admin/bookings',
  authenticate,
  requireRole([
    Role.SUPER_ADMIN,
    Role.OPS_ADMIN,
    Role.FINANCE_ADMIN,
    Role.SUPPORT_AGENT,
    Role.REPORTING_ONLY,
  ]),
  listAdminBookingsHandler,
);

bookingsRouter.patch(
  '/admin/bookings/:id/override',
  authenticate,
  requireRole([Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.COMPANY_ADMIN]),
  idempotent(),
  adminOverrideBookingHandler,
);
