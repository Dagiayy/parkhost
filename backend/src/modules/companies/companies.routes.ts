import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  getCompanyHandler,
  listCompaniesHandler,
  updateCompanyDetailsHandler,
  updateCompanyStatusHandler,
} from './companies.controller';
import { updateCompanyDetailsSchema, updateCompanyStatusSchema } from './companies.schemas';

// Company creation stays exclusively inside signupProvider (see companies.service.ts) -
// there is no POST /companies route.
export const companiesRouter = Router();

// List companies (Super Admin sees all/filtered; owner/member sees their own company)
companiesRouter.get('/companies', requireAuth, asyncHandler(listCompaniesHandler));

// Get company by ID
companiesRouter.get('/companies/:id', requireAuth, asyncHandler(getCompanyHandler));

// Edit company details (Owner or Super Admin)
companiesRouter.patch(
  '/companies/:id',
  requireAuth,
  idempotent(),
  validateBody(updateCompanyDetailsSchema),
  asyncHandler(updateCompanyDetailsHandler),
);

// Approve/Suspend company & set commission - the service itself already picks the right
// permission per status value (CAN_SUSPEND_ACCOUNTS for ->SUSPENDED, CAN_APPROVE_OPERATORS
// otherwise - see companies.service.ts::updateCompanyStatus), so this route only needs to
// admit the roles that could plausibly hold either one; no requirePermission() here would
// be redundant at best and wrong at worst (a flat CAN_APPROVE_OPERATORS gate would block
// a SUPPORT_AGENT who only has CAN_SUSPEND_ACCOUNTS from ever reaching the real check).
companiesRouter.patch(
  '/companies/:id/status',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.ONBOARDING_OFFICER, Role.SUPPORT_AGENT),
  idempotent(),
  validateBody(updateCompanyStatusSchema),
  asyncHandler(updateCompanyStatusHandler),
);
