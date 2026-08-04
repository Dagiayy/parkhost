import { Request, Response, NextFunction } from 'express';
import { PaymentStatus } from '@prisma/client';
import { env } from '../../config/env';
import {
  handlePaymentWebhook,
  listFacilityPayments,
  listAdminPayments,
  createRefundRequest,
  approveRefundRequest,
  rejectRefundRequest,
  listRefundRequests,
  getReceiptByPaymentId,
  calculateCompanySettlements,
  listSettlements,
  settleCompanyPayout,
  recordCashPayment,
  getFinancialConfig,
} from './payments.service';
import { finalizeBookingConfirmationIfPending } from '../bookings/bookings.service';
import {
  paymentWebhookSchema,
  listPaymentsQuerySchema,
  listAdminPaymentsQuerySchema,
  createRefundSchema,
  rejectRefundSchema,
  calculateSettlementSchema,
  recordCashPaymentSchema,
} from './payments.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function paymentWebhookHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const providedSecret = req.get('x-webhook-secret');
    if (!env.PAYMENT_WEBHOOK_SECRET || providedSecret !== env.PAYMENT_WEBHOOK_SECRET) {
      return res.status(401).json({ error: 'Unauthorized', message: 'Invalid or missing webhook secret' });
    }

    const validated = paymentWebhookSchema.parse(req.body);
    const payment = await handlePaymentWebhook(validated, req);

    if (payment.status === PaymentStatus.SUCCESSFUL && payment.bookingId) {
      await finalizeBookingConfirmationIfPending(payment.bookingId, null, req);
    }

    res.json({ received: true, paymentId: payment.id, status: payment.status });
  } catch (error) {
    next(error);
  }
}

export async function recordCashPaymentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = recordCashPaymentSchema.parse(req.body);
    const payment = await recordCashPayment({ ...validated, actor: actorFromReq(req) }, req);
    res.status(201).json(payment);
  } catch (error) {
    next(error);
  }
}

export async function listFacilityPaymentsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listPaymentsQuerySchema.parse(req.query);
    const result = await listFacilityPayments(req.params.facilityId, actorFromReq(req), validated);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listAdminPaymentsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listAdminPaymentsQuerySchema.parse(req.query);
    const result = await listAdminPayments(validated);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getFinancialConfigHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json(getFinancialConfig());
  } catch (error) {
    next(error);
  }
}

export async function createRefundHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createRefundSchema.parse(req.body);
    const result = await createRefundRequest({ ...validated, actor: actorFromReq(req) }, req);
    res.status(result.autoApproved ? 200 : 202).json(result);
  } catch (error) {
    next(error);
  }
}

export async function approveRefundHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await approveRefundRequest(req.params.id, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function rejectRefundHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = rejectRefundSchema.parse(req.body);
    const result = await rejectRefundRequest(req.params.id, validated.reason, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listRefundRequestsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await listRefundRequests(actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getReceiptHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getReceiptByPaymentId(req.params.paymentId, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function calculateSettlementsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = calculateSettlementSchema.parse(req.body);
    const result = await calculateCompanySettlements({ ...validated, actor: actorFromReq(req) }, req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listSettlementsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await listSettlements(actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function settlePayoutHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await settleCompanyPayout(req.params.id, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
