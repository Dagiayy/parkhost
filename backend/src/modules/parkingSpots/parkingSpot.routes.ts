import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody, validateQuery } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  approveSpotHandler,
  createSpotHandler,
  getSpotForAdminHandler,
  listMySpotsHandler,
  listSpotsForAdminHandler,
  rejectSpotHandler,
} from './parkingSpot.controller';
import { createParkingSpotSchema, listParkingSpotsQuerySchema, rejectParkingSpotSchema } from './parkingSpot.schemas';

export const parkingSpotRouter = Router();

// Provider: submit spots for review and track their own listings.
parkingSpotRouter.post(
  '/provider/parking-spots',
  requireAuth,
  requireRole(Role.PROVIDER),
  validateBody(createParkingSpotSchema),
  asyncHandler(createSpotHandler),
);
parkingSpotRouter.get(
  '/provider/parking-spots',
  requireAuth,
  requireRole(Role.PROVIDER),
  asyncHandler(listMySpotsHandler),
);

// Admin: verify (approve/reject) spots submitted by providers.
parkingSpotRouter.get(
  '/admin/parking-spots',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateQuery(listParkingSpotsQuerySchema),
  asyncHandler(listSpotsForAdminHandler),
);
parkingSpotRouter.get(
  '/admin/parking-spots/:id',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  asyncHandler(getSpotForAdminHandler),
);
parkingSpotRouter.patch(
  '/admin/parking-spots/:id/approve',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  asyncHandler(approveSpotHandler),
);
parkingSpotRouter.patch(
  '/admin/parking-spots/:id/reject',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateBody(rejectParkingSpotSchema),
  asyncHandler(rejectSpotHandler),
);
