import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody, validateQuery } from '../../middleware/validate';
import { asyncHandler } from '../../lib/asyncHandler';
import {
  createAttendantHandler,
  deactivateAttendantHandler,
  deactivateUserHandler,
  listAllUsersHandler,
  listAttendantsHandler,
  updateUserRoleHandler,
} from './users.controller';
import { createAttendantSchema, listAllUsersQuerySchema, updateUserRoleSchema } from './users.schemas';

export const usersRouter = Router();

// Provider-scoped: manage attendants under their own company.
usersRouter.post(
  '/provider/attendants',
  requireAuth,
  requireRole(Role.PROVIDER),
  validateBody(createAttendantSchema),
  asyncHandler(createAttendantHandler),
);
usersRouter.get(
  '/provider/attendants',
  requireAuth,
  requireRole(Role.PROVIDER),
  asyncHandler(listAttendantsHandler),
);
usersRouter.patch(
  '/provider/attendants/:id/deactivate',
  requireAuth,
  requireRole(Role.PROVIDER),
  asyncHandler(deactivateAttendantHandler),
);

// Admin-scoped: manage all users.
usersRouter.get(
  '/admin/users',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateQuery(listAllUsersQuerySchema),
  asyncHandler(listAllUsersHandler),
);
usersRouter.patch(
  '/admin/users/:id/deactivate',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  asyncHandler(deactivateUserHandler),
);
usersRouter.patch(
  '/admin/users/:id/role',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  validateBody(updateUserRoleSchema),
  asyncHandler(updateUserRoleHandler),
);
