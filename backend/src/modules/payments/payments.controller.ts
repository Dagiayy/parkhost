import { Request, Response, NextFunction } from 'express';
import { PaymentStatus } from '@prisma/client';
import { env } from '../../config/env';
import { handlePaymentWebhook, listFacilityPayments } from './payments.service';
import { finalizeBookingConfirmationIfPending } from '../bookings/bookings.service';
import { paymentWebhookSchema, listPaymentsQuerySchema } from './payments.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

/**
 * Provider-to-server, not a logged-in caller - authenticated via a shared secret header
 * instead of requireAuth. PAYMENT_WEBHOOK_SECRET unset means this endpoint can never
 * authenticate anything (rejects every call) rather than accepting requests wide open,
 * same "safe to leave unset" posture as the rest of env.ts's optional secrets.
 *
 * Orchestrates across modules/payments and modules/bookings at this layer, not inside
 * either service - payments.service.ts deliberately never imports bookings.service.ts
 * (which already imports processPayment from payments.service.ts; importing back would
 * be a circular dependency), so "settle the payment, then finish the booking it unblocks"
 * lives here instead.
 */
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

export async function listFacilityPaymentsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listPaymentsQuerySchema.parse(req.query);
    const result = await listFacilityPayments(req.params.facilityId, actorFromReq(req), validated);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
