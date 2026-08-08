import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createVehicleHandler,
  deleteVehicleHandler,
  listVehiclesAdminHandler,
  listVehiclesHandler,
  setDefaultVehicleHandler,
  updateVehicleHandler,
  updateVehicleVerificationHandler,
} from './vehicles.controller';
import { createVehicleSchema, updateVehicleSchema, updateVehicleVerificationSchema } from './vehicles.schemas';

// The /vehicles routes below are driver self-service only - every handler scopes to
// req.user!.id (vehicles.service.ts), never a client-supplied driverId. The /admin/vehicles
// routes at the bottom are the admin/support verification queue.
export const vehiclesRouter = Router();

vehiclesRouter.post(
  '/vehicles',
  requireAuth,
  requireRole(Role.DRIVER),
  idempotent(),
  validateBody(createVehicleSchema),
  asyncHandler(createVehicleHandler),
);

vehiclesRouter.get('/vehicles', requireAuth, requireRole(Role.DRIVER), asyncHandler(listVehiclesHandler));

vehiclesRouter.patch(
  '/vehicles/:id',
  requireAuth,
  requireRole(Role.DRIVER),
  idempotent(),
  validateBody(updateVehicleSchema),
  asyncHandler(updateVehicleHandler),
);

vehiclesRouter.delete(
  '/vehicles/:id',
  requireAuth,
  requireRole(Role.DRIVER),
  idempotent(),
  asyncHandler(deleteVehicleHandler),
);

vehiclesRouter.patch(
  '/vehicles/:id/default',
  requireAuth,
  requireRole(Role.DRIVER),
  idempotent(),
  asyncHandler(setDefaultVehicleHandler),
);

// Admin/support verification queue (see vehicles.service.ts's listVehiclesForAdmin doc
// comment for why this is role-gated only, no requirePermission). SUPPORT_AGENT is
// included since vehicle verification is driver-facing account review, the same kind of
// work as disputes/incidents - not an operator-approval or financial action.
vehiclesRouter.get(
  '/admin/vehicles',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  asyncHandler(listVehiclesAdminHandler),
);

vehiclesRouter.patch(
  '/admin/vehicles/:id/verification',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  validateBody(updateVehicleVerificationSchema),
  asyncHandler(updateVehicleVerificationHandler),
);
