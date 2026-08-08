import { z } from 'zod';

export const listNotificationsQuerySchema = z.object({
  unreadOnly: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;

// Matches NotificationPreference's 7 boolean columns in schema.prisma exactly - see
// NOTIFICATION_CATEGORY_BY_TYPE in notifications.service.ts for which notification
// `type` values each one gates.
export const updateNotificationPreferencesSchema = z.object({
  reservationConfirmations: z.boolean().optional(),
  reservationReminders: z.boolean().optional(),
  reservationChanges: z.boolean().optional(),
  paymentConfirmations: z.boolean().optional(),
  parkingVehicleAlerts: z.boolean().optional(),
  promotionsOffers: z.boolean().optional(),
  systemAnnouncements: z.boolean().optional(),
});

export type UpdateNotificationPreferencesInput = z.infer<typeof updateNotificationPreferencesSchema>;

export const broadcastNotificationSchema = z.object({
  type: z.enum(['SYSTEM_ANNOUNCEMENT', 'PROMOTION']),
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(1000),
  // Omit to send to every DRIVER; set to target exactly one user (any role, e.g. a
  // support agent following up with one driver about their specific account).
  targetUserId: z.string().uuid().optional(),
});

export type BroadcastNotificationInput = z.infer<typeof broadcastNotificationSchema>;
