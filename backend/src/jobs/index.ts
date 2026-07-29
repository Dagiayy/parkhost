import { Job } from 'bullmq';
import { QueueName } from '../lib/queue/definitions';
import { processBookingExpiry } from './bookingExpiry.job';
import { processNoShowExpiry } from './noShowExpiry.job';
import { processHoldExpiryReminderJob } from './holdExpiryReminder.job';
import { processArrivalReminderJob } from './arrivalReminder.job';
import { processOverstayDetection } from './overstayDetection.job';
import { processNotificationDelivery } from './notificationDelivery.job';
import { processOfflineSyncReconciliation } from './offlineSyncReconciliation.job';
import { processSettlementCalculation } from './settlementCalculation.job';
import { processRefundProcessing } from './refundProcessing.job';
import { processCapacityReconciliation } from './capacityReconciliation.job';
import { processDailyStatsAggregation } from './dailyStatsAggregation.job';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type JobProcessor = (job: Job<any>) => Promise<void>;

/** One processor per named queue - worker.ts creates exactly one BullMQ Worker per entry. */
export const jobProcessors: Record<QueueName, JobProcessor> = {
  'booking-expiry': processBookingExpiry,
  'no-show-expiry': processNoShowExpiry,
  'hold-expiry-reminder': processHoldExpiryReminderJob,
  'arrival-reminder': processArrivalReminderJob,
  'overstay-detection': processOverstayDetection,
  'notification-delivery': processNotificationDelivery,
  'offline-sync-reconciliation': processOfflineSyncReconciliation,
  'settlement-calculation': processSettlementCalculation,
  'refund-processing': processRefundProcessing,
  'capacity-reconciliation': processCapacityReconciliation,
  'daily-stats-aggregation': processDailyStatsAggregation,
};
