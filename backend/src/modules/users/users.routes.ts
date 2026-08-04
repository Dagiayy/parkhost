import { Router } from 'express';
import { Permission, Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import { validateBody, validateQuery } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  activateUserHandler,
  addUserNoteHandler,
  createAttendantHandler,
  deactivateAttendantHandler,
  deactivateUserHandler,
  getUserBookingsHandler,
  getUserPaymentsHandler,
  getUserPermissionsHandler,
  getUserProfileHandler,
  getUserReviewsHandler,
  getUserSessionsHandler,
  getUserStatsHandler,
  listAllUsersHandler,
  listAttendantsHandler,
  listUserNotesHandler,
  revokeAttendantSessionsHandler,
  revokeUserSessionsHandler,
  updateUserPermissionsHandler,
  updateUserRoleHandler,
} from './users.controller';
import {
  createAttendantSchema,
  createUserNoteSchema,
  listAllUsersQuerySchema,
  updateUserPermissionsSchema,
  updateUserRoleSchema,
  userStatsQuerySchema,
} from './users.schemas';

export const usersRouter = Router();

// Provider-scoped: manage attendants under their own company.
usersRouter.post(
  '/provider/attendants',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  requirePermission(Permission.CAN_MANAGE_STAFF),
  idempotent(),
  validateBody(createAttendantSchema),
  asyncHandler(createAttendantHandler),
);
usersRouter.get(
  '/provider/attendants',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  asyncHandler(listAttendantsHandler),
);
usersRouter.patch(
  '/provider/attendants/:id/deactivate',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  requirePermission(Permission.CAN_MANAGE_STAFF),
  asyncHandler(deactivateAttendantHandler),
);
// The "reset attendant PIN" building block (Phase 1, once PIN auth exists): forces
// re-authentication without deactivating the account. See users.service.ts.
usersRouter.post(
  '/provider/attendants/:id/revoke-sessions',
  requireAuth,
  requireRole(Role.COMPANY_ADMIN),
  requirePermission(Permission.CAN_MANAGE_STAFF),
  idempotent(),
  asyncHandler(revokeAttendantSessionsHandler),
);

// Admin-scoped: manage all users. Listing has no permission concept (it's a lookup, not
// a mutation) - widened to every role that plausibly needs to find an account for their
// own job (support investigating a ticket, finance tracing a payment, onboarding
// checking an operator's account).
// Same admin-lookup role set as GET /admin/users below, applied to every read-only
// user-profile endpoint (stats, profile, bookings, payments, reviews, sessions, notes) -
// none of these mutate anything, so no requirePermission() beyond "is a lookup-capable
// admin role" is needed. Registered before /admin/users/:id so "stats" is never swallowed
// as an :id path param.
const ADMIN_USER_LOOKUP_ROLES = [Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.FINANCE_ADMIN, Role.SUPPORT_AGENT, Role.ONBOARDING_OFFICER] as const;

usersRouter.get(
  '/admin/users/stats',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  validateQuery(userStatsQuerySchema),
  asyncHandler(getUserStatsHandler),
);
usersRouter.get(
  '/admin/users',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  validateQuery(listAllUsersQuerySchema),
  asyncHandler(listAllUsersHandler),
);
usersRouter.get(
  '/admin/users/:id',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  asyncHandler(getUserProfileHandler),
);
usersRouter.get(
  '/admin/users/:id/bookings',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  asyncHandler(getUserBookingsHandler),
);
usersRouter.get(
  '/admin/users/:id/payments',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  asyncHandler(getUserPaymentsHandler),
);
usersRouter.get(
  '/admin/users/:id/reviews',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  asyncHandler(getUserReviewsHandler),
);
usersRouter.get(
  '/admin/users/:id/sessions',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  asyncHandler(getUserSessionsHandler),
);
usersRouter.get(
  '/admin/users/:id/notes',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  asyncHandler(listUserNotesHandler),
);
usersRouter.post(
  '/admin/users/:id/notes',
  requireAuth,
  requireRole(...ADMIN_USER_LOOKUP_ROLES),
  idempotent(),
  validateBody(createUserNoteSchema),
  asyncHandler(addUserNoteHandler),
);
usersRouter.patch(
  '/admin/users/:id/activate',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  requirePermission(Permission.CAN_SUSPEND_ACCOUNTS),
  asyncHandler(activateUserHandler),
);
usersRouter.patch(
  '/admin/users/:id/deactivate',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  requirePermission(Permission.CAN_SUSPEND_ACCOUNTS),
  asyncHandler(deactivateUserHandler),
);
// Phase 13's suspicious-login handling: force re-authentication without deactivating.
usersRouter.post(
  '/admin/users/:id/revoke-sessions',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  requirePermission(Permission.CAN_SUSPEND_ACCOUNTS),
  idempotent(),
  asyncHandler(revokeUserSessionsHandler),
);
// Role and permission grants stay SUPER_ADMIN-only, deliberately not widened alongside
// everything else above - handing any other Admin Dashboard role the ability to assign
// roles or grant permissions (including to themselves) would be a privilege-escalation
// path, not a job-function widening. This is the one place CLAUDE.md's "independently
// toggleable, not bundled into a role" permission model still needs a single trusted
// gatekeeper.
usersRouter.patch(
  '/admin/users/:id/role',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateBody(updateUserRoleSchema),
  asyncHandler(updateUserRoleHandler),
);
usersRouter.get(
  '/admin/users/:id/permissions',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  asyncHandler(getUserPermissionsHandler),
);
usersRouter.patch(
  '/admin/users/:id/permissions',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateBody(updateUserPermissionsSchema),
  asyncHandler(updateUserPermissionsHandler),
);
