import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { paymentWebhookHandler, listFacilityPaymentsHandler } from './payments.controller';

export const paymentsRouter = Router();

// Public (provider-to-server) - authenticated via X-Webhook-Secret inside the handler,
// not requireAuth. Only ever settles a payment that's already PENDING (see
// payments.service.ts::handlePaymentWebhook) - it can't create or overwrite a
// gateway-unconfirmed charge.
paymentsRouter.post('/webhooks/payments', paymentWebhookHandler);

// Reconciliation view - company-scoped like every other facility-scoped list.
paymentsRouter.get(
  '/facilities/:facilityId/payments',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT),
  listFacilityPaymentsHandler,
);
