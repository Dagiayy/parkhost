import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import {
  createBookingHandler,
  createBookingOnBehalfHandler,
  confirmBookingMockHandler,
  lookupBookingHandler,
  cancelBookingHandler,
  getBookingByIdHandler,
  listDriverBookingsHandler,
  listFacilityBookingsHandler,
  listAdminBookingsHandler,
  adminOverrideBookingHandler,
  moveBookingHandler,
} from './bookings.controller';

export const bookingsRouter = Router();

const STAFF_ROLES = [Role.ONFIELD_ATTENDANT, Role.COMPANY_ADMIN, Role.SUPER_ADMIN];

// Driver routes
bookingsRouter.post('/driver/bookings', requireAuth, requireRole(Role.DRIVER), idempotent(), createBookingHandler);

bookingsRouter.get('/driver/bookings', requireAuth, requireRole(Role.DRIVER), listDriverBookingsHandler);

// Attendant's code-lookup ("I have a QR/numeric code, not a booking id") - registered
// before /bookings/:id-shaped routes below so "lookup" is never captured as an :id.
bookingsRouter.get('/bookings/lookup', requireAuth, requireRole(...STAFF_ROLES), lookupBookingHandler);

// GET-by-id is shared by the owning driver and facility staff (attendant verifying at
// the gate, manager/admin investigating) - requireRole allows all four; assertBookingAccess
// inside the service does the actual ownership/company-scope narrowing per caller.
bookingsRouter.get('/driver/bookings/:id', requireAuth, requireRole(Role.DRIVER, ...STAFF_ROLES), getBookingByIdHandler);

bookingsRouter.post(
  '/driver/bookings/:id/cancel',
  requireAuth,
  requireRole(Role.DRIVER, Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  cancelBookingHandler,
);

// Mock confirmation endpoint for Phase 6 dev testing (until Phase 8 payment gateway) -
// still only the driver who owns the booking, or their facility's manager/admin.
bookingsRouter.post(
  '/bookings/:id/confirm-mock',
  requireAuth,
  requireRole(Role.DRIVER, Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  confirmBookingMockHandler,
);

// Gate operations (check-in/check-out) are deliberately NOT exposed here as raw
// booking-id routes - bookings.service.ts::checkInBooking/checkOutBooking are still the
// underlying state-machine transitions, but the only HTTP surface for them is now
// modules/sessions (POST /sessions/check-in/*, POST /sessions/:id/check-out), which
// always opens/closes a ParkingSession alongside the booking transition. A direct
// /bookings/:id/check-in route would let a real check-in happen with zero session
// record - exactly the "orphaned session" Rule #10 forbids.

// Manual space-move: "attendant moves a booking to another available space within the
// facility" - since the flat capacity-pool model has no finer granularity than the
// facility itself yet, this reassigns the booking's facility. Attendant-triggerable
// (unlike the SUPER_ADMIN/COMPANY_ADMIN-only overrides below), always through
// capacity.service.ts's reserve/release, never a direct facilityId field edit.
bookingsRouter.patch('/bookings/:id/move', requireAuth, requireRole(...STAFF_ROLES), idempotent(), moveBookingHandler);

// Facility Manager & Attendant view
bookingsRouter.get(
  '/facilities/:facilityId/bookings',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT),
  listFacilityBookingsHandler,
);

// Super Admin platform routes. Deliberately SUPER_ADMIN-only, not the other five
// Admin Dashboard roles (OPS_ADMIN/FINANCE_ADMIN/SUPPORT_AGENT/ONBOARDING_OFFICER/
// REPORTING_ONLY) - CLAUDE.md §5: those roles are stubbed with zero permissions and
// "nothing gates on them until Phase 13," so granting any of them real booking
// visibility/authority here would be the first place that gets violated.
bookingsRouter.get('/admin/bookings', requireAuth, requireRole(Role.SUPER_ADMIN), listAdminBookingsHandler);

// Admin/Manager override: "create booking on behalf of a customer" - manager scoped to
// their own company's facilities (enforced in createBookingOnBehalf via assertCompanyScope),
// SUPER_ADMIN unrestricted. Goes through the same createBookingCore as a driver's own
// booking - capacity reservation, hold timer, and audit are never bypassed.
bookingsRouter.post(
  '/admin/bookings',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN),
  idempotent(),
  createBookingOnBehalfHandler,
);

bookingsRouter.patch(
  '/admin/bookings/:id/override',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN),
  idempotent(),
  adminOverrideBookingHandler,
);
