import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import { createReviewHandler, listFacilityReviewsHandler, replyToReviewHandler } from './reviews.controller';

export const reviewsRouter = Router();

// Driver-only, one per COMPLETED booking - see reviews.service.ts::createReview.
reviewsRouter.post(
  '/driver/bookings/:id/review',
  requireAuth,
  requireRole(Role.DRIVER),
  idempotent(),
  createReviewHandler,
);

// Any authenticated role can read a facility's reviews (drivers deciding where to book,
// managers/admins monitoring) - no company-scope restriction on the read side.
reviewsRouter.get('/facilities/:id/reviews', requireAuth, listFacilityReviewsHandler);

// Manager reply - company-scoped inside the service (assertCompanyScope), same pattern
// as every other manager-side mutation.
reviewsRouter.post(
  '/manager/reviews/:id/reply',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN),
  idempotent(),
  replyToReviewHandler,
);
