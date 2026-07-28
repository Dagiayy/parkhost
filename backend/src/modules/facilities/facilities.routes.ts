import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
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
  updateFacilityHandler,
  updateFacilityStatusHandler,
} from './facilities.controller';
import {
  createFacilitySchema,
  updateFacilitySchema,
  updateFacilityStatusSchema,
} from './facilities.schemas';

export const facilitiesRouter = Router();

// Public / Driver / Auth: Search & List facilities
facilitiesRouter.get('/facilities', asyncHandler(listFacilitiesHandler));

// Get single facility details
facilitiesRouter.get('/facilities/:id', asyncHandler(getFacilityHandler));

// Get live capacity counters for a facility
facilitiesRouter.get('/facilities/:id/capacity', asyncHandler(getFacilityCapacityHandler));

// Provider/Manager: Register facility
facilitiesRouter.post(
  '/facilities',
  requireAuth,
  requireRole(Role.PROVIDER, Role.SUPER_ADMIN),
  validateBody(createFacilitySchema),
  asyncHandler(createFacilityHandler),
);

// Edit facility details
facilitiesRouter.patch(
  '/facilities/:id',
  requireAuth,
  requireRole(Role.PROVIDER, Role.SUPER_ADMIN),
  validateBody(updateFacilitySchema),
  asyncHandler(updateFacilityHandler),
);

// Update status (Admin approval/rejection or Manager operational toggle)
facilitiesRouter.patch(
  '/facilities/:id/status',
  requireAuth,
  requireRole(Role.PROVIDER, Role.SUPER_ADMIN, Role.ATTENDANT),
  validateBody(updateFacilityStatusSchema),
  asyncHandler(updateFacilityStatusHandler),
);

// Attendant / Manager / Admin: Walk-in entry occupancy
facilitiesRouter.post(
  '/facilities/:id/capacity/occupy-walkin',
  requireAuth,
  requireRole(Role.ATTENDANT, Role.PROVIDER, Role.SUPER_ADMIN),
  asyncHandler(occupyWalkinHandler),
);

// Attendant / Manager / Admin: Walk-in exit release
facilitiesRouter.post(
  '/facilities/:id/capacity/release-walkin',
  requireAuth,
  requireRole(Role.ATTENDANT, Role.PROVIDER, Role.SUPER_ADMIN),
  asyncHandler(releaseWalkinHandler),
);

// Reservation capacity lock (Internal / Provider / Admin)
facilitiesRouter.post(
  '/facilities/:id/capacity/reserve-space',
  requireAuth,
  requireRole(Role.PROVIDER, Role.SUPER_ADMIN),
  asyncHandler(reserveSpaceHandler),
);

// Reservation capacity release (Internal / Provider / Admin)
facilitiesRouter.post(
  '/facilities/:id/capacity/release-space',
  requireAuth,
  requireRole(Role.PROVIDER, Role.SUPER_ADMIN),
  asyncHandler(releaseSpaceHandler),
);
