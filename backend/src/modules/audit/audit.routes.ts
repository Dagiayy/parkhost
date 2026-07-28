import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateQuery } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import { listAuditLogsHandler } from './audit.controller';
import { listAuditLogsQuerySchema } from './audit.schemas';

export const auditRouter = Router();

// SUPER_ADMIN only, matching every other admin.* route today - the ONBOARDING/Ops/etc.
// Admin Dashboard roles stay stubbed until Phase 13 (see planroles.md).
auditRouter.get(
  '/admin/audit-logs',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateQuery(listAuditLogsQuerySchema),
  asyncHandler(listAuditLogsHandler),
);
