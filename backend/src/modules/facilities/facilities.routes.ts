import { Router } from 'express';
import { Permission, Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import { validateBody, validateQuery } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createFacilityHandler,
  getFacilityCapacityHandler,
  getFacilityHandler,
  listFacilitiesHandler,
  occupyWalkinHandler,
  releaseSpaceHandler,
  releaseWalkinHandler,
  reserveSpaceHandler,
  searchFacilitiesHandler,
  updateFacilityHandler,
  updateFacilityStatusHandler,
} from './facilities.controller';
import {
  createFacilitySchema,
  searchFacilitiesQuerySchema,
  updateFacilitySchema,
  updateFacilityStatusSchema,
} from './facilities.schemas';

export const facilitiesRouter = Router();

// Public / Driver / Auth: Search & List facilities
facilitiesRouter.get('/facilities', asyncHandler(listFacilitiesHandler));

// Public: Phase 4 driver-facing discovery (radius / neighborhood / landmark text
// match) - registered before GET /facilities/:id so "search" is never swallowed as an
// :id path param.
facilitiesRouter.get(
  '/facilities/search',
  validateQuery(searchFacilitiesQuerySchema),
  asyncHandler(searchFacilitiesHandler),
);

// Get single facility details
facilitiesRouter.get('/facilities/:id', asyncHandler(getFacilityHandler));

// Get live capacity counters for a facility
facilitiesRouter.get('/facilities/:id/capacity', asyncHandler(getFacilityCapacityHandler));

// Manager/Admin: Register facility
facilitiesRouter.post(
  '/facilities',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  idempotent(),
  validateBody(createFacilitySchema),
  asyncHandler(createFacilityHandler),
);

// Edit facility details (manager: own facility's hours/entrance-info/capacity split;
// admin: anything, including reassigning companyId)
facilitiesRouter.patch(
  '/facilities/:id',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  idempotent(),
  validateBody(updateFacilitySchema),
  asyncHandler(updateFacilityHandler),
);

// Update status: admin approval/rejection/suspension, or manager's operational toggle
facilitiesRouter.patch(
  '/facilities/:id/status',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN, Role.ONFIELD_ATTENDANT),
  idempotent(),
  validateBody(updateFacilityStatusSchema),
  asyncHandler(updateFacilityStatusHandler),
);

// Attendant / Manager / Admin: Walk-in entry occupancy
facilitiesRouter.post(
  '/facilities/:id/capacity/occupy-walkin',
  requireAuth,
  requireRole(Role.ONFIELD_ATTENDANT, Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(occupyWalkinHandler),
);

// Attendant / Manager / Admin: Walk-in exit release
facilitiesRouter.post(
  '/facilities/:id/capacity/release-walkin',
  requireAuth,
  requireRole(Role.ONFIELD_ATTENDANT, Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(releaseWalkinHandler),
);

// Reservation capacity lock (Internal / Manager / Admin)
facilitiesRouter.post(
  '/facilities/:id/capacity/reserve-space',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(reserveSpaceHandler),
);

// Reservation capacity release (Internal / Manager / Admin)
facilitiesRouter.post(
  '/facilities/:id/capacity/release-space',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(releaseSpaceHandler),
);
