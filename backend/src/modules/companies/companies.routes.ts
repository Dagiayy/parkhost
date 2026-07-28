import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createCompanyHandler,
  getCompanyHandler,
  listCompaniesHandler,
  updateCompanyDetailsHandler,
  updateCompanyStatusHandler,
} from './companies.controller';
import {
  createCompanySchema,
  updateCompanyDetailsSchema,
  updateCompanyStatusSchema,
} from './companies.schemas';

export const companiesRouter = Router();

// Provider/Manager: Register company
companiesRouter.post(
  '/companies',
  requireAuth,
  requireRole(Role.PROVIDER, Role.SUPER_ADMIN),
  validateBody(createCompanySchema),
  asyncHandler(createCompanyHandler),
);

// List companies (Super Admin sees all/filtered; Provider sees owned/member company)
companiesRouter.get(
  '/companies',
  requireAuth,
  asyncHandler(listCompaniesHandler),
);

// Get company by ID
companiesRouter.get(
  '/companies/:id',
  requireAuth,
  asyncHandler(getCompanyHandler),
);

// Edit company details (Owner or Super Admin)
companiesRouter.patch(
  '/companies/:id',
  requireAuth,
  validateBody(updateCompanyDetailsSchema),
  asyncHandler(updateCompanyDetailsHandler),
);

// Approve/Suspend company & set commission (Super Admin only)
companiesRouter.patch(
  '/companies/:id/status',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateBody(updateCompanyStatusSchema),
  asyncHandler(updateCompanyStatusHandler),
);
