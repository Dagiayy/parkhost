import { Job } from 'bullmq';
import { logger } from '../lib/logger';
import { getPaymentProvider } from '../lib/payments';

// Executes an already-approved refund against the payment provider (Rule #9: refunds
// above threshold need admin sign-off - that approval must stay a synchronous admin
// action; only enqueue here *after* approval, never before it). The provider call
// itself is real (lib/payments), even though there's no Payment model yet to persist
// the result against - once one exists, this job also needs to write the outcome back
// to that row, not just log it.
export interface RefundProcessingJobPayload {
  paymentId: string;
  providerReference: string;
  amount: number;
  approvedByUserId: string;
}

export async function processRefundProcessing(job: Job<RefundProcessingJobPayload>): Promise<void> {
  const result = await getPaymentProvider().refund({
    providerReference: job.data.providerReference,
    amount: job.data.amount,
  });
  logger.info(
    { paymentId: job.data.paymentId, result },
    'refund-processing: provider call completed (no Payment row to persist the result against yet)',
  );
}
