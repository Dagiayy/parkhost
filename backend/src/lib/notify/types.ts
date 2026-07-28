export type NotificationChannel = 'push' | 'sms' | 'in_app';

export interface NotificationPayload {
  channel: NotificationChannel;
  // Recipient identifier - shape depends on channel (email/user id for in_app, phone
  // number for sms, device/user id for push). Kept generic until a channel-specific
  // provider is chosen.
  to: string;
  subject?: string;
  message: string;
}

export interface NotificationSender {
  send(payload: NotificationPayload): Promise<void>;
}
