import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { idempotent } from '../../middleware/idempotency';
import {
  paymentWebhookHandler,
  listFacilityPaymentsHandler,
  createRefundHandler,
  approveRefundHandler,
  rejectRefundHandler,
  listRefundRequestsHandler,
  getReceiptHandler,
  calculateSettlementsHandler,
  listSettlementsHandler,
  settlePayoutHandler,
  recordCashPaymentHandler,
} from './payments.controller';

export const paymentsRouter = Router();

// Public webhook
paymentsRouter.post('/webhooks/payments', paymentWebhookHandler);

// Standalone cash payment recording (Phase 10: independently offline-queueable, not
// only reachable via checkout) - idempotent for the same offline-retry reason every
// other attendant-facing mutating route is.
paymentsRouter.post(
  '/payments/cash',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT),
  idempotent(),
  recordCashPaymentHandler,
);

// Reconciliation view
paymentsRouter.get(
  '/facilities/:facilityId/payments',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT),
  listFacilityPaymentsHandler,
);

// Refund endpoints (Rule #9 threshold approval queue)
paymentsRouter.post(
  '/admin/refunds',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN),
  idempotent(),
  createRefundHandler,
);

paymentsRouter.get(
  '/admin/refunds',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN),
  listRefundRequestsHandler,
);

paymentsRouter.post(
  '/admin/refunds/:id/approve',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  idempotent(),
  approveRefundHandler,
);

paymentsRouter.post(
  '/admin/refunds/:id/reject',
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  idempotent(),
  rejectRefundHandler,
);

// Receipt endpoints
paymentsRouter.get(
  '/payments/:paymentId/receipt',
  requireAuth,
  getReceiptHandler,
);

// Settlement endpoints
paymentsRouter.post(
  '/admin/settlements/calculate',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  idempotent(),
  calculateSettlementsHandler,
);

paymentsRouter.get(
  '/admin/settlements',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.FINANCE_ADMIN),
  listSettlementsHandler,
);

paymentsRouter.post(
  '/admin/settlements/:id/payout',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  idempotent(),
  settlePayoutHandler,
);
