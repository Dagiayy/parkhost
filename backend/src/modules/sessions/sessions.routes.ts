import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import {
  checkInByCodeHandler,
  checkInByPlateHandler,
  checkInByPhoneHandler,
  walkInRegistrationHandler,
  checkOutSessionHandler,
  listFacilitySessionsHandler,
} from './sessions.controller';

export const sessionsRouter = Router();

// Attendant/manager/admin only - this is the Onsite Attendant App's surface (CLAUDE.md
// §2: entry/exit verification and walk-in registration are exactly its job).
const STAFF_ROLES = [Role.ONFIELD_ATTENDANT, Role.COMPANY_ADMIN, Role.SUPER_ADMIN];

// Idempotent on every mutating route: CLAUDE.md's offline-first requirement for the
// Attendant App means a check-in can be retried after a dropped connection without
// double-opening a session or double-claiming capacity.

// By QR scan or by numeric code - same request shape, same underlying lookup
// (Booking.qrCode / Booking.numericCode), so one endpoint serves both.
sessionsRouter.post('/sessions/check-in/code', requireAuth, requireRole(...STAFF_ROLES), idempotent(), checkInByCodeHandler);

// By plate lookup - finds a CONFIRMED reservation at the given facility.
sessionsRouter.post('/sessions/check-in/plate', requireAuth, requireRole(...STAFF_ROLES), idempotent(), checkInByPlateHandler);

// By phone lookup - same contract as plate lookup, for a driver who can't produce a code.
sessionsRouter.post('/sessions/check-in/phone', requireAuth, requireRole(...STAFF_ROLES), idempotent(), checkInByPhoneHandler);

// Walk-in registration - no reservation, pulls from walkinCapacity, never reservableCapacity.
sessionsRouter.post('/sessions/walk-in', requireAuth, requireRole(...STAFF_ROLES), idempotent(), walkInRegistrationHandler);

// Check-out: closes the session, releases capacity (reservable or walk-in, whichever it
// held), confirms payment for whatever is owed, and - for a reservation-linked session -
// transitions the booking to COMPLETED via the same Phase 6 checkOutBooking.
sessionsRouter.post('/sessions/:id/check-out', requireAuth, requireRole(...STAFF_ROLES), idempotent(), checkOutSessionHandler);

// Facility's live session list (both reservation-linked and walk-in) - company-scoped
// like the equivalent booking list.
sessionsRouter.get('/facilities/:facilityId/sessions', requireAuth, requireRole(...STAFF_ROLES), listFacilitySessionsHandler);
