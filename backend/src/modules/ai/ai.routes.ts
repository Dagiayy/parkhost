import { Router } from 'express';
import { Role } from '@prisma/client';
import { aiController } from './ai.controller';
import { requireAuth, requireRole, optionalAuth } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';

const router = Router();

// POST /api/v1/ai/query - stays reachable without login (the public home page's driver
// search widget needs it), but optionalAuth populates req.user when a token IS present so
// ai.service.ts can scope MANAGER_REPORT/ADMIN_SQL-style intents to a real, permissioned
// actor instead of guessing role from the client-supplied body field.
router.post('/query', optionalAuth, (req, res) => aiController.handlePrompt(req, res));

// POST /api/v1/ai/driver/chat - conversational tool-calling assistant that can search
// real facilities and create a real Pending-Payment booking on the driver's behalf.
// idempotent() covers the case where a turn ends in create_booking - a retried POST
// with the same Idempotency-Key replays the stored response instead of double-booking.
router.post('/driver/chat', requireAuth, requireRole(Role.DRIVER), idempotent(), (req, res) => aiController.handleDriverChat(req, res));

export default router;
