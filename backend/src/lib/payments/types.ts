export interface ChargeRequest {
  amount: number;
  currency: string;
  /** Caller-supplied idempotency key - a real provider must dedupe on this, never on amount+timestamp. */
  reference: string;
  description?: string;
}

export interface ChargeResult {
  providerReference: string;
  status: 'succeeded' | 'pending' | 'failed';
}

export interface RefundRequest {
  providerReference: string;
  amount: number;
  reason?: string;
}

export interface RefundResult {
  providerReference: string;
  status: 'succeeded' | 'pending' | 'failed';
}

/**
 * Implemented by every payment provider (mobile money, bank, and the "mock" dev/test
 * backend). Business logic depends on this interface only, never on a specific
 * provider - see lib/payments/index.ts for how PAYMENT_PROVIDER/PAYMENT_MODE pick one.
 */
export interface PaymentProvider {
  charge(request: ChargeRequest): Promise<ChargeResult>;
  refund(request: RefundRequest): Promise<RefundResult>;
}
