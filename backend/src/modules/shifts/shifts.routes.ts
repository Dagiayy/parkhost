import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import { startShiftHandler, endShiftHandler, listFacilityShiftsHandler } from './shifts.controller';

export const shiftsRouter = Router();

shiftsRouter.post('/shifts/start', requireAuth, requireRole(Role.ONFIELD_ATTENDANT), idempotent(), startShiftHandler);

// Ending a shift is deliberately open to the attendant themself or a manager/admin
// force-closing one (shifts.service.ts's endShift enforces exactly that split) - not
// role-gated tighter here, since "which roles" isn't the real check, "is this your own
// shift or your own company's facility" is.
shiftsRouter.post(
  '/shifts/:id/end',
  requireAuth,
  requireRole(Role.ONFIELD_ATTENDANT, Role.COMPANY_ADMIN, Role.SUPER_ADMIN, Role.OPS_ADMIN),
  idempotent(),
  endShiftHandler,
);

shiftsRouter.get(
  '/facilities/:id/shifts',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.OPS_ADMIN, Role.ONFIELD_ATTENDANT),
  listFacilityShiftsHandler,
);
