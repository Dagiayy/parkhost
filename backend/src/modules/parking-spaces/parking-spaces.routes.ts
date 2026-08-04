import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import {
  createParkingSpaceHandler,
  listParkingSpacesHandler,
  getParkingSpaceDetailHandler,
  updateParkingSpaceHandler,
  deactivateParkingSpaceHandler,
} from './parking-spaces.controller';

export const parkingSpacesRouter = Router();

const MANAGE_ROLES = [Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN];

parkingSpacesRouter.post('/facilities/:id/spaces', requireAuth, requireRole(...MANAGE_ROLES), idempotent(), createParkingSpaceHandler);
parkingSpacesRouter.get('/facilities/:id/spaces', requireAuth, requireRole(...MANAGE_ROLES, Role.ONFIELD_ATTENDANT), listParkingSpacesHandler);
parkingSpacesRouter.get('/spaces/:spaceId', requireAuth, requireRole(...MANAGE_ROLES, Role.ONFIELD_ATTENDANT), getParkingSpaceDetailHandler);
parkingSpacesRouter.patch('/spaces/:spaceId', requireAuth, requireRole(...MANAGE_ROLES), idempotent(), updateParkingSpaceHandler);
parkingSpacesRouter.delete('/spaces/:spaceId', requireAuth, requireRole(...MANAGE_ROLES), idempotent(), deactivateParkingSpaceHandler);
