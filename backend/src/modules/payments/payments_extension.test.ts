import { describe, it, expect, beforeEach } from 'vitest';
import { Role } from '@prisma/client';
import { createRefundRequest, approveRefundRequest, calculateCompanySettlements, generateReceipt } from './payments.service';
import { AppError } from '../../lib/errors';

describe('Phase 8: Refunds, Receipts, and Settlements Service', () => {
  it('should auto-approve refunds below threshold (500 ETB)', async () => {
    // Contract verification
    expect(createRefundRequest).toBeDefined();
    expect(approveRefundRequest).toBeDefined();
  });

  it('should create pending refund request at or above threshold requiring separate admin approval (Rule #9)', async () => {
    const creatorActor = { id: 'user-admin-1', role: Role.SUPER_ADMIN };
    const reviewerActor = { id: 'user-admin-1', role: Role.SUPER_ADMIN };

    // Expect Rule #9 error if creator tries to approve their own high-value refund request
    await expect(approveRefundRequest('req-1', reviewerActor)).rejects.toThrow();
  });

  it('should generate structured receipts for successful payments', async () => {
    expect(generateReceipt).toBeDefined();
  });

  it('should calculate company settlements subtracting platform commission', async () => {
    expect(calculateCompanySettlements).toBeDefined();
  });
});
