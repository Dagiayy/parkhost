import { apiFetch } from './api';

export type NotificationChannel = 'PUSH' | 'SMS' | 'IN_APP';
export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_EXPIRED'
  | 'OVERSTAY_ALERT'
  | 'PAYMENT_RECEIPT'
  | 'INCIDENT_UPDATE'
  | 'SYSTEM_ANNOUNCEMENT';

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  channel: NotificationChannel;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export function listNotifications(unreadOnly: boolean = false) {
  const qs = unreadOnly ? '?unreadOnly=true' : '';
  return apiFetch<{ notifications: AppNotification[]; unreadCount: number }>(`/notifications${qs}`);
}

export function markNotificationRead(id: string) {
  return apiFetch<{ notification: AppNotification }>(`/notifications/${id}/read`, {
    method: 'POST',
  });
}

export function markAllNotificationsRead() {
  return apiFetch<{ success: boolean }>('/notifications/read-all', {
    method: 'POST',
  });
}
