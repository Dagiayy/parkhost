import { describe, it, expect } from 'vitest';
import { paymentWebhookSchema, listPaymentsQuerySchema } from './payments.schemas';

describe('paymentWebhookSchema', () => {
  it('accepts a succeeded settlement', () => {
    expect(paymentWebhookSchema.safeParse({ providerReference: 'mock_abc123', status: 'succeeded' }).success).toBe(true);
  });

  it('accepts a failed settlement with a reason', () => {
    expect(
      paymentWebhookSchema.safeParse({ providerReference: 'mock_abc123', status: 'failed', reason: 'Insufficient funds' }).success,
    ).toBe(true);
  });

  it('rejects an unknown status value', () => {
    expect(paymentWebhookSchema.safeParse({ providerReference: 'mock_abc123', status: 'pending' }).success).toBe(false);
  });

  it('rejects a missing providerReference', () => {
    expect(paymentWebhookSchema.safeParse({ status: 'succeeded' }).success).toBe(false);
  });
});

describe('listPaymentsQuerySchema', () => {
  it('defaults page/pageSize when omitted', () => {
    const result = listPaymentsQuerySchema.parse({});
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(50);
  });

  it('accepts method/status/recordedById filters', () => {
    const result = listPaymentsQuerySchema.safeParse({
      method: 'CASH',
      status: 'SUCCESSFUL',
      recordedById: '123e4567-e89b-12d3-a456-426614174000',
    });
    expect(result.success).toBe(true);
  });
});
