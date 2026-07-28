import { logger } from '../logger';
import { NotificationPayload, NotificationSender } from './types';

// Dev/test sender - logs instead of calling a real push/SMS provider (no Africa's
// Talking/Twilio/FCM credentials exist yet). Swapping in a real provider later means
// implementing NotificationSender in a new file and pointing getNotificationSender() at
// it - nothing that calls enqueue('notification-delivery', ...) needs to change.
export class LogNotificationSender implements NotificationSender {
  async send(payload: NotificationPayload): Promise<void> {
    logger.info(
      { channel: payload.channel, to: payload.to, subject: payload.subject },
      `[notification:${payload.channel}] ${payload.message}`,
    );
  }
}
