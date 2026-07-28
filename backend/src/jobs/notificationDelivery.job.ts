import { Job } from 'bullmq';
import { getNotificationSender, NotificationPayload } from '../lib/notify';

export type NotificationDeliveryJobPayload = NotificationPayload;

export async function processNotificationDelivery(job: Job<NotificationDeliveryJobPayload>): Promise<void> {
  await getNotificationSender().send(job.data);
}
