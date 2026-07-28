import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody, validateQuery } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import { listCompaniesForAdminHandler, updateCompanyStatusHandler } from './company.controller';
import { listCompaniesQuerySchema, updateCompanyStatusSchema } from './company.schemas';

export const companyRouter = Router();

// SUPER_ADMIN only for now, matching every other admin.* route today - ONBOARDING_OFFICER
// is the CLAUDE.md §5 role this conceptually belongs to, but per planroles.md that role
// (and the rest of ADMIN_DASHBOARD_ROLES) stays stubbed, unwired, until Phase 13.
companyRouter.get(
  '/admin/companies',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateQuery(listCompaniesQuerySchema),
  asyncHandler(listCompaniesForAdminHandler),
);

companyRouter.patch(
  '/admin/companies/:id/status',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  idempotent(),
  validateBody(updateCompanyStatusSchema),
  asyncHandler(updateCompanyStatusHandler),
);
