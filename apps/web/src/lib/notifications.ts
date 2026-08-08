import { apiFetch } from './api';

// Notification.type is a free-form string column (no DB enum) - these are the values
// actually used across the backend today (grep for `type: '...'` under
// NotificationService.sendSafe call sites), not an exhaustive contract.
export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'ARRIVAL_REMINDER'
  | 'EXPIRATION_REMINDER'
  | 'CANCELLATION'
  | 'NEW_RESERVATION'
  | 'OVERSTAY_WARNING'
  | 'FACILITY_NEARLY_FULL'
  | 'FACILITY_CLOSED'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILED'
  | 'REFUND_PROCESSED'
  | 'INCIDENT_ESCALATED'
  | 'SECURITY_NEW_DEVICE_LOGIN'
  | 'SECURITY_ACCOUNT_LOCKED'
  | 'SYSTEM_ANNOUNCEMENT'
  | 'PROMOTION'
  | (string & {});

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  channels: string[];
  payload: Record<string, unknown>;
  readAt?: string | null;
  createdAt: string;
}

export interface ListNotificationsResult {
  notifications: AppNotification[];
  total: number;
  unreadCount: number;
  page: number;
  pageSize: number;
}

export function listNotifications(params: { unreadOnly?: boolean; page?: number; pageSize?: number } = {}) {
  const qs = new URLSearchParams();
  if (params.unreadOnly) qs.set('unreadOnly', 'true');
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  const s = qs.toString();
  return apiFetch<ListNotificationsResult>(`/notifications${s ? `?${s}` : ''}`);
}

// Both endpoints return the raw updated row(s) - markAsRead a single Notification,
// markAllAsRead a Prisma updateMany result - not wrapped in a named object.
export function markNotificationRead(id: string) {
  return apiFetch<AppNotification>(`/notifications/${id}/read`, { method: 'POST' });
}

export function markAllNotificationsRead() {
  return apiFetch<{ count: number }>('/notifications/read-all', { method: 'POST' });
}

// Admin "New Announcement" composer - SUPER_ADMIN/OPS_ADMIN/SUPPORT_AGENT only (see
// notifications.routes.ts). Omit targetUserId to send to every DRIVER.
export function broadcastNotification(input: {
  type: 'SYSTEM_ANNOUNCEMENT' | 'PROMOTION';
  title: string;
  body: string;
  targetUserId?: string;
}) {
  return apiFetch<{ recipientCount: number }>('/admin/notifications/broadcast', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
