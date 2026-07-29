import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import { batchSyncHandler, getOfflineCacheHandler } from './sync.controller';

export const syncRouter = Router();

// Attendant offline sync batch-accept endpoint
syncRouter.post(
  '/attendant/sync',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT),
  idempotent(),
  batchSyncHandler,
);

// Downloadable offline verification cache
syncRouter.get(
  '/attendant/facilities/:facilityId/offline-cache',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT),
  getOfflineCacheHandler,
);
