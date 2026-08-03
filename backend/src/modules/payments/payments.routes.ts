import { Router } from 'express';
import { Permission, Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { requirePermission } from '../../middleware/permission';
import { idempotent } from '../../middleware/idempotency';
import {
  paymentWebhookHandler,
  listFacilityPaymentsHandler,
  listAdminPaymentsHandler,
  getFinancialConfigHandler,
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

// Admin transaction ledger - platform-wide with no per-company scoping logic (unlike the
// facility-scoped route above), so restricted to roles that never have their own
// companyId (CLAUDE.md §5) - a COMPANY_ADMIN here would see every other operator's
// transactions, not just their own.
paymentsRouter.get(
  '/admin/payments',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.FINANCE_ADMIN, Role.REPORTING_ONLY),
  listAdminPaymentsHandler,
);

// Financial Configuration tab (read-only) - same role restriction as the transaction
// ledger above, for the same reason (no per-company scoping, and per the page's own UX
// note, financial config is SUPER_ADMIN/FINANCE_ADMIN-only visibility).
paymentsRouter.get(
  '/admin/financial-config',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  getFinancialConfigHandler,
);

// Refund endpoints (Rule #9 threshold approval queue). Creating/listing stays
// role+company-scope gated only (no requirePermission) - COMPANY_ADMIN doesn't have
// CAN_PROCESS_REFUNDS by default (see lib/permissions.ts) and has always been able to
// create/list refunds for their own facilities regardless; adding a permission gate here
// would regress that. FINANCE_ADMIN/SUPPORT_AGENT are Phase 13 additions - both do have
// CAN_PROCESS_REFUNDS by default, so they're covered either way.
paymentsRouter.post(
  '/admin/refunds',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.FINANCE_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  createRefundHandler,
);

paymentsRouter.get(
  '/admin/refunds',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.COMPANY_ADMIN, Role.FINANCE_ADMIN, Role.SUPPORT_AGENT),
  listRefundRequestsHandler,
);

// Approval/rejection is genuinely new ground (was SUPER_ADMIN-only with no permission
// check at all) - safe to add requirePermission here since nothing existing depends on
// the old gate. SUPPORT_AGENT deliberately excluded: they create refund requests
// (complaint resolution) but Rule #9's "separate admin approval" is Finance's call, not
// the same team that filed the request.
paymentsRouter.post(
  '/admin/refunds/:id/approve',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  requirePermission(Permission.CAN_PROCESS_REFUNDS),
  idempotent(),
  approveRefundHandler,
);

paymentsRouter.post(
  '/admin/refunds/:id/reject',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.FINANCE_ADMIN),
  requirePermission(Permission.CAN_PROCESS_REFUNDS),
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
