import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import { updateDriverProfileHandler } from './drivers.controller';
import { updateDriverProfileSchema } from './drivers.schemas';

export const driversRouter = Router();

// Self-service only - the caller's own profile (preferred language, emergency contact),
// not a general "manage any user's profile" endpoint. See users.service.ts for the
// admin-facing equivalent.
driversRouter.patch(
  '/drivers/me',
  requireAuth,
  requireRole(Role.DRIVER),
  idempotent(),
  validateBody(updateDriverProfileSchema),
  asyncHandler(updateDriverProfileHandler),
);
