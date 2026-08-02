import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import {
  createMaintenanceLogHandler,
  listMaintenanceLogsHandler,
  setMaintenanceLogStatusHandler,
  resolveMaintenanceLogHandler,
} from './maintenance-logs.controller';

export const maintenanceLogsRouter = Router();

const STAFF_ROLES = [Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN, Role.ONFIELD_ATTENDANT];

maintenanceLogsRouter.post('/facilities/:id/maintenance-logs', requireAuth, requireRole(...STAFF_ROLES), idempotent(), createMaintenanceLogHandler);
maintenanceLogsRouter.get('/facilities/:id/maintenance-logs', requireAuth, requireRole(...STAFF_ROLES), listMaintenanceLogsHandler);
maintenanceLogsRouter.patch(
  '/maintenance-logs/:logId/status',
  requireAuth,
  requireRole(...STAFF_ROLES),
  idempotent(),
  setMaintenanceLogStatusHandler,
);
maintenanceLogsRouter.post(
  '/maintenance-logs/:logId/resolve',
  requireAuth,
  requireRole(...STAFF_ROLES),
  idempotent(),
  resolveMaintenanceLogHandler,
);
