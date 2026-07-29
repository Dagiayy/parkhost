import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateQuery } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import { listAuditLogsHandler } from './audit.controller';
import { listAuditLogsQuerySchema } from './audit.schemas';

export const auditRouter = Router();

// Phase 13: widened to OPS_ADMIN, the closest analog to a compliance/operations
// reviewer role - not the other four, since the full audit log spans every entity type
// platform-wide (including other admins' own actions), broader than any single Finance/
// Support/Onboarding/Reporting job needs.
auditRouter.get(
  '/admin/audit-logs',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN),
  validateQuery(listAuditLogsQuerySchema),
  asyncHandler(listAuditLogsHandler),
);
