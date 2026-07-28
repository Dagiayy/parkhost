import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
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
  requireAuth,
  requireRole([Role.DRIVER]),
  idempotent(),
  createBookingHandler,
);

bookingsRouter.get(
  '/driver/bookings',
  requireAuth,
  requireRole([Role.DRIVER]),
  listDriverBookingsHandler,
);

bookingsRouter.get(
  '/driver/bookings/:id',
  requireAuth,
  getBookingByIdHandler,
);

bookingsRouter.post(
  '/driver/bookings/:id/cancel',
  requireAuth,
  idempotent(),
  cancelBookingHandler,
);

// Mock confirmation endpoint for Phase 6 dev testing (until Phase 8 payment gateway)
bookingsRouter.post(
  '/bookings/:id/confirm-mock',
  requireAuth,
  idempotent(),
  confirmBookingMockHandler,
);

// Facility Manager & Attendant view
bookingsRouter.get(
  '/facilities/:facilityId/bookings',
  requireAuth,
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
  requireAuth,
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
  requireAuth,
  requireRole([Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.COMPANY_ADMIN]),
  idempotent(),
  adminOverrideBookingHandler,
);
