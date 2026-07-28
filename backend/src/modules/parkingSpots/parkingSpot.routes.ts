import { Router } from 'express';
import { Permission, Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import { validateBody, validateQuery } from '../../middleware/validate';
import { uploadImage } from '../../middleware/upload';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  approveSpotHandler,
  createSpotHandler,
  getSpotForAdminHandler,
  listMySpotsHandler,
  listSpotsForAdminHandler,
  rejectSpotHandler,
  uploadEntrancePhotoHandler,
} from './parkingSpot.controller';
import { createParkingSpotSchema, listParkingSpotsQuerySchema, rejectParkingSpotSchema } from './parkingSpot.schemas';

export const parkingSpotRouter = Router();

// Provider: submit spots for review and track their own listings.
parkingSpotRouter.post(
  '/provider/parking-spots',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  idempotent(),
  validateBody(createParkingSpotSchema),
  asyncHandler(createSpotHandler),
);
parkingSpotRouter.get(
  '/provider/parking-spots',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  asyncHandler(listMySpotsHandler),
);
parkingSpotRouter.post(
  '/provider/parking-spots/:id/entrance-photo',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  // Idempotency-Key runs after multer, not before - it needs req.file parsed to hash it.
  uploadImage.single('photo'),
  idempotent(),
  asyncHandler(uploadEntrancePhotoHandler),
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
// Idempotency-Key matters here too: getPendingSpotOrThrow() rejects a second approve/
// reject on an already-reviewed spot with a 409, which without a replay would make a
// network-drop retry of a *successful* review look like a client error.
parkingSpotRouter.patch(
  '/admin/parking-spots/:id/approve',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(approveSpotHandler),
);
parkingSpotRouter.patch(
  '/admin/parking-spots/:id/reject',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  idempotent(),
  validateBody(rejectParkingSpotSchema),
  asyncHandler(rejectSpotHandler),
);
