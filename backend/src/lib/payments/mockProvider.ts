import { randomUUID } from 'crypto';
import { logger } from '../logger';
import { ChargeRequest, ChargeResult, PaymentProvider, RefundRequest, RefundResult } from './types';

// The only PaymentProvider implementation today - no mobile-money/bank gateway is
// integrated yet (Telebirr/Chapa/SantimPay are enum values in config/env.ts, ready for
// when one is chosen, but nothing calls out to them). Always "succeeds" without any
// network call, so it's safe to run in every environment including production sandboxes
// - env.ts separately refuses to boot with APP_ENV=production and PAYMENT_PROVIDER=mock.
export class MockPaymentProvider implements PaymentProvider {
  async charge(request: ChargeRequest): Promise<ChargeResult> {
    logger.info({ reference: request.reference, amount: request.amount, currency: request.currency }, 'mock payment charge');
    return { providerReference: `mock_${randomUUID()}`, status: 'succeeded' };
  }

  async refund(request: RefundRequest): Promise<RefundResult> {
    logger.info({ providerReference: request.providerReference, amount: request.amount }, 'mock payment refund');
    return { providerReference: `mock_refund_${randomUUID()}`, status: 'succeeded' };
  }
}
