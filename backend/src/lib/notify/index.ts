import { NotificationSender } from './types';
import { LogNotificationSender } from './logSender';

let sender: NotificationSender | undefined;

export function getNotificationSender(): NotificationSender {
  if (!sender) {
    sender = new LogNotificationSender();
  }
  return sender;
}

export * from './types';
