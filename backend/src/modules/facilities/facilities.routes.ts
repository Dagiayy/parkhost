import { Router } from 'express';
import { Permission, Role } from '@prisma/client';
import { optionalAuth, requireAuth, requireRole } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import { validateBody, validateQuery } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { publicRateLimiter } from '../../middleware/rateLimit';
import { uploadImage } from '../../middleware/upload';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createFacilityHandler,
  getFacilityCapacityHandler,
  getFacilityHandler,
  listFacilitiesHandler,
  notifyAffectedCustomersHandler,
  occupyWalkinHandler,
  releaseSpaceHandler,
  releaseWalkinHandler,
  reserveSpaceHandler,
  searchFacilitiesHandler,
  updateFacilityHandler,
  updateFacilityStatusHandler,
  uploadEntrancePhotoHandler,
  uploadFacilityPhotoHandler,
} from './facilities.controller';
import {
  createFacilitySchema,
  searchFacilitiesQuerySchema,
  updateFacilitySchema,
  updateFacilityStatusSchema,
} from './facilities.schemas';
import {
  createPriceChangeRequestHandler,
  getFacilityPriceQuoteHandler,
  getFacilityPricingHandler,
  listFacilityPriceChangeRequestsHandler,
  listPriceChangeRequestsQueueHandler,
  reviewPriceChangeRequestHandler,
  upsertFacilityPricingHandler,
} from '../pricing/pricing.controller';
import {
  createPriceChangeRequestSchema,
  listPriceChangeRequestsQuerySchema,
  priceQuoteQuerySchema,
  reviewPriceChangeRequestSchema,
  upsertFacilityPricingSchema,
} from '../pricing/pricing.schemas';

export const facilitiesRouter = Router();

// Public / Driver / Auth: Search & List facilities - callable without an account (so
// still behind the tighter publicRateLimiter, the cheapest possible scrape/bot target),
// but optionalAuth means a real SUPER_ADMIN/COMPANY_ADMIN token is actually recognized -
// without it, req.user is never populated on this route (only requireAuth ever sets it),
// so listFacilities() silently fell back to the APPROVED+ACTIVE public view for every
// caller, admin included.
facilitiesRouter.get('/facilities', publicRateLimiter, optionalAuth, asyncHandler(listFacilitiesHandler));

// Public: Phase 4 driver-facing discovery (radius / neighborhood / landmark text
// match) - registered before GET /facilities/:id so "search" is never swallowed as an
// :id path param.
facilitiesRouter.get(
  '/facilities/search',
  publicRateLimiter,
  validateQuery(searchFacilitiesQuerySchema),
  asyncHandler(searchFacilitiesHandler),
);

// Get single facility details
facilitiesRouter.get('/facilities/:id', publicRateLimiter, asyncHandler(getFacilityHandler));

// Get live capacity counters for a facility
facilitiesRouter.get('/facilities/:id/capacity', asyncHandler(getFacilityCapacityHandler));

// Manager/Admin: Register facility
facilitiesRouter.post(
  '/facilities',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  idempotent(),
  validateBody(createFacilitySchema),
  asyncHandler(createFacilityHandler),
);

// Manager/Admin: upload one entrance/facility photo - only reachable once the facility
// itself exists (the storage key is scoped by facilityId, see prefixes.ts), so the
// create-facility UI calls POST /facilities first and this once per selected file after.
// multer runs before idempotent() so a replayed Idempotency-Key can see req.file.
facilitiesRouter.post(
  '/facilities/:id/entrance-photo',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  uploadImage.single('photo'),
  idempotent(),
  asyncHandler(uploadEntrancePhotoHandler),
);

// Manager/Admin: upload one descriptive "what does this spot look like" photo - distinct
// from entrance-photo above (how to get in), shown to drivers so they can visually
// confirm they've found the right place. Same upload/idempotency pattern.
facilitiesRouter.post(
  '/facilities/:id/photo',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  uploadImage.single('photo'),
  idempotent(),
  asyncHandler(uploadFacilityPhotoHandler),
);

// Edit facility details (manager: own facility's hours/entrance-info/capacity split;
// admin: anything, including reassigning companyId)
facilitiesRouter.patch(
  '/facilities/:id',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  idempotent(),
  validateBody(updateFacilitySchema),
  asyncHandler(updateFacilityHandler),
);

// Update status: admin approval/rejection/suspension, or manager's operational toggle.
// The service itself picks CAN_SUSPEND_ACCOUNTS vs CAN_APPROVE_OPERATORS per status
// value - this just admits the roles that could plausibly hold either.
facilitiesRouter.patch(
  '/facilities/:id/status',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN, Role.ONFIELD_ATTENDANT, Role.OPS_ADMIN, Role.ONBOARDING_OFFICER, Role.SUPPORT_AGENT),
  idempotent(),
  validateBody(updateFacilityStatusSchema),
  asyncHandler(updateFacilityStatusHandler),
);

// Manual re-send of the "facility closed" notification to every driver with a still-live
// CONFIRMED reservation there (see facilities.service.ts::notifyAffectedCustomers for why
// this is more than just re-triggering the automatic on-transition hook). Same role list
// as the operational-status toggle, minus ONFIELD_ATTENDANT/ONBOARDING_OFFICER - this is a
// customer-communication action, not a day-to-day operational one.
facilitiesRouter.post(
  '/facilities/:id/notify-offline',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  asyncHandler(notifyAffectedCustomersHandler),
);

// Attendant / Manager / Admin: Walk-in entry occupancy
facilitiesRouter.post(
  '/facilities/:id/capacity/occupy-walkin',
  requireAuth,
  requireRole(Role.ONFIELD_ATTENDANT, Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(occupyWalkinHandler),
);

// Attendant / Manager / Admin: Walk-in exit release
facilitiesRouter.post(
  '/facilities/:id/capacity/release-walkin',
  requireAuth,
  requireRole(Role.ONFIELD_ATTENDANT, Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(releaseWalkinHandler),
);

// Reservation capacity lock (Internal / Manager / Admin)
facilitiesRouter.post(
  '/facilities/:id/capacity/reserve-space',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(reserveSpaceHandler),
);

// Reservation capacity release (Internal / Manager / Admin)
facilitiesRouter.post(
  '/facilities/:id/capacity/release-space',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN),
  idempotent(),
  asyncHandler(releaseSpaceHandler),
);

// Phase 5: view the facility's configured pricing table - company-scoped like
// updateFacility (assertCompanyScope inside the service), not public - the raw
// commission/cancellation-fee/overstay numbers aren't driver-facing. FINANCE_ADMIN added
// alongside SUPER_ADMIN - they can already write pricing via the PATCH below
// (CAN_CHANGE_PRICES), so excluding them from the read side here was a gap, not a
// deliberate restriction.
facilitiesRouter.get(
  '/facilities/:id/pricing',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  asyncHandler(getFacilityPricingHandler),
);

// Set the facility's pricing table - CAN_CHANGE_PRICES only (CLAUDE.md Rule #4: this *is*
// the admin-approval action, not a manager self-service control - COMPANY_ADMIN has
// CAN_EDIT_FACILITY but never CAN_CHANGE_PRICES by default, see lib/permissions.ts).
// Phase 13: FINANCE_ADMIN gets CAN_CHANGE_PRICES by default, since pricing approval is
// squarely their job. A true partial patch, not full-replace (see
// pricing.service.ts::upsertFacilityPricing) - only hourlyRate/overstayChargePerHour are
// required on every call.
facilitiesRouter.patch(
  '/facilities/:id/pricing',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  requirePermission(Permission.CAN_CHANGE_PRICES),
  idempotent(),
  validateBody(upsertFacilityPricingSchema),
  asyncHandler(upsertFacilityPricingHandler),
);

// Public: "given facility, arrival, departure -> total price" (Phase 5) - same
// public-read posture as GET /facilities/:id and /facilities/search, so a driver can
// preview cost before committing to a reservation.
facilitiesRouter.get(
  '/facilities/:id/price-quote',
  publicRateLimiter,
  validateQuery(priceQuoteQuerySchema),
  asyncHandler(getFacilityPriceQuoteHandler),
);

// Phase 5b: the manager's side of Rule #4 - COMPANY_ADMIN only (not ONFIELD_ATTENDANT;
// CLAUDE.md §2 excludes pricing from the Attendant App's surface entirely), and
// deliberately no CAN_CHANGE_PRICES requirement here - requesting is exactly what a
// manager without that permission is allowed to do. This route can never write
// FacilityPricing; see priceChangeRequests.service.ts.
facilitiesRouter.post(
  '/facilities/:id/pricing/requests',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  requirePermission(Permission.CAN_EDIT_FACILITY),
  idempotent(),
  validateBody(createPriceChangeRequestSchema),
  asyncHandler(createPriceChangeRequestHandler),
);

// View a single facility's request history - company-scoped like GET .../pricing.
facilitiesRouter.get(
  '/facilities/:id/pricing/requests',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN, Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  asyncHandler(listFacilityPriceChangeRequestsHandler),
);

// Cross-facility pending-approval queue.
facilitiesRouter.get(
  '/admin/pricing-requests',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  validateQuery(listPriceChangeRequestsQuerySchema),
  asyncHandler(listPriceChangeRequestsQueueHandler),
);

// The actual admin-approval action (CLAUDE.md Rule #4) - CAN_CHANGE_PRICES-gated same as
// the direct-write endpoint, since approving *is* a direct write (see
// priceChangeRequests.service.ts::reviewPriceChangeRequest). This is the one and only
// place a PENDING request's requestedChanges can ever reach FacilityPricing.
facilitiesRouter.patch(
  '/admin/pricing-requests/:id/status',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  requirePermission(Permission.CAN_CHANGE_PRICES),
  idempotent(),
  validateBody(reviewPriceChangeRequestSchema),
  asyncHandler(reviewPriceChangeRequestHandler),
);
