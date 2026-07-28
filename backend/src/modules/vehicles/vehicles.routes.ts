import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createVehicleHandler,
  deleteVehicleHandler,
  listVehiclesHandler,
  setDefaultVehicleHandler,
  updateVehicleHandler,
} from './vehicles.controller';
import { createVehicleSchema, updateVehicleSchema } from './vehicles.schemas';

// Driver self-service only, throughout - every handler scopes to req.user!.id
// (vehicles.service.ts), never a client-supplied driverId. No admin/support view onto
// another driver's vehicles exists yet - out of MVP scope for this phase.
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
