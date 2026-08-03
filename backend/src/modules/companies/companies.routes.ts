import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { uploadDocument, uploadImage } from '../../middleware/upload';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createCompanyHandler,
  getCompanyHandler,
  listCompaniesHandler,
  listCompanyDocumentsHandler,
  updateCompanyDetailsHandler,
  updateCompanyStatusHandler,
  updateCompanyVerificationHandler,
  uploadCompanyDocumentHandler,
  uploadCompanyLogoHandler,
} from './companies.controller';
import {
  createCompanySchema,
  updateCompanyDetailsSchema,
  updateCompanyStatusSchema,
  updateCompanyVerificationSchema,
  uploadCompanyDocumentSchema,
} from './companies.schemas';

export const companiesRouter = Router();

// List companies (Super Admin sees all/filtered; owner/member sees their own company)
companiesRouter.get('/companies', requireAuth, asyncHandler(listCompaniesHandler));

// Admin-initiated operator creation (onboarding spec) - mirrors signupProvider's atomic
// Company+COMPANY_ADMIN creation (see companies.service.ts::createCompanyByAdmin), gated
// by CAN_APPROVE_OPERATORS inside the service itself (same pattern as the /status route
// below), so the roles admitted here are just the ones that could plausibly hold it.
companiesRouter.post(
  '/companies',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.ONBOARDING_OFFICER),
  idempotent(),
  validateBody(createCompanySchema),
  asyncHandler(createCompanyHandler),
);

// Get single company by ID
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

// Document verification status (Pending Review / Verified / Rejected) - distinct from
// /status above (see CompanyVerificationStatus's doc comment in schema.prisma).
companiesRouter.patch(
  '/companies/:id/verification',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.ONBOARDING_OFFICER),
  idempotent(),
  validateBody(updateCompanyVerificationSchema),
  asyncHandler(updateCompanyVerificationHandler),
);

// Compliance document upload (trade license, legal rep ID, tax clearance, signed
// contract) - multer runs before validateBody/idempotent so a replayed Idempotency-Key
// can see req.file, same ordering as facilities.routes.ts's entrance-photo upload.
companiesRouter.post(
  '/companies/:id/documents',
  requireAuth,
  uploadDocument.single('document'),
  validateBody(uploadCompanyDocumentSchema),
  idempotent(),
  asyncHandler(uploadCompanyDocumentHandler),
);

companiesRouter.get('/companies/:id/documents', requireAuth, asyncHandler(listCompanyDocumentsHandler));

// Company logo (branding, shown on receipts) - reuses the image-only multer instance,
// same constraints as facility photos.
companiesRouter.post(
  '/companies/:id/logo',
  requireAuth,
  uploadImage.single('logo'),
  idempotent(),
  asyncHandler(uploadCompanyLogoHandler),
);
