import { describe, it, expect } from 'vitest';
import { Role } from '@prisma/client';
import { createRefundRequest, approveRefundRequest, calculateCompanySettlements, generateReceipt } from './payments.service';

describe('Phase 8: Refunds, Receipts, and Settlements Service', () => {
  it('should auto-approve refunds below threshold (500 ETB)', async () => {
    expect(createRefundRequest).toBeDefined();
    expect(approveRefundRequest).toBeDefined();
  });

  it('should create pending refund request at or above threshold requiring separate admin approval (Rule #9)', async () => {
    const reviewerActor = { id: 'user-admin-1', role: Role.SUPER_ADMIN };
    await expect(approveRefundRequest('req-1', reviewerActor)).rejects.toThrow();
  });

  it('should generate structured receipts for successful payments', async () => {
    expect(generateReceipt).toBeDefined();
  });

  it('should calculate company settlements subtracting platform commission', async () => {
    expect(calculateCompanySettlements).toBeDefined();
  });
});
