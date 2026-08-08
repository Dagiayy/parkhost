import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { logger } from '../../lib/logger';
import { AuditLogger } from '../../lib/audit';
import {
  BroadcastNotificationInput,
  ListNotificationsQuery,
  UpdateNotificationPreferencesInput,
} from './notifications.schemas';

// The 7 categories a driver can see/toggle under Settings -> Notification Preferences.
// Field names match NotificationPreference's boolean columns exactly.
type NotificationPreferenceCategory =
  | 'reservationConfirmations'
  | 'reservationReminders'
  | 'reservationChanges'
  | 'paymentConfirmations'
  | 'parkingVehicleAlerts'
  | 'promotionsOffers'
  | 'systemAnnouncements';

// Only notification `type`s that map here are gated by preference at all - every other
// type (security alerts, attendant/manager-facing operational alerts like
// FACILITY_NEARLY_FULL or CASH_MISMATCH) always sends, same as before this model existed.
const NOTIFICATION_CATEGORY_BY_TYPE: Partial<Record<string, NotificationPreferenceCategory>> = {
  BOOKING_CONFIRMED: 'reservationConfirmations',
  ARRIVAL_REMINDER: 'reservationReminders',
  EXPIRATION_REMINDER: 'reservationReminders',
  CANCELLATION: 'reservationChanges',
  FACILITY_CLOSED: 'reservationChanges',
  PAYMENT_SUCCESS: 'paymentConfirmations',
  PAYMENT_FAILED: 'paymentConfirmations',
  REFUND_PROCESSED: 'paymentConfirmations',
  OVERSTAY_WARNING: 'parkingVehicleAlerts',
  PROMOTION: 'promotionsOffers',
  SYSTEM_ANNOUNCEMENT: 'systemAnnouncements',
};

export type NotificationChannel = 'PUSH' | 'SMS' | 'IN_APP';

export interface SendNotificationInput {
  userId: string;
  type: string;
  title: string;
  body: string;
  payload?: Record<string, any>;
  channels?: NotificationChannel[];
}

// Registry mapping event types to default channels
const DEFAULT_CHANNEL_REGISTRY: Record<string, NotificationChannel[]> = {
  BOOKING_CONFIRMED: ['PUSH', 'SMS', 'IN_APP'],
  PAYMENT_SUCCESS: ['PUSH', 'IN_APP'],
  PAYMENT_FAILED: ['PUSH', 'SMS', 'IN_APP'],
  CANCELLATION: ['PUSH', 'IN_APP'],
  ARRIVAL_REMINDER: ['PUSH', 'IN_APP'],
  EXPIRATION_REMINDER: ['PUSH', 'IN_APP'],
  OVERSTAY_WARNING: ['PUSH', 'SMS', 'IN_APP'],
  REFUND_PROCESSED: ['PUSH', 'IN_APP'],
  FACILITY_CLOSED: ['PUSH', 'SMS', 'IN_APP'],
  NEW_RESERVATION: ['PUSH', 'IN_APP'],
  DRIVER_APPROACHING: ['PUSH', 'IN_APP'],
  FACILITY_NEARLY_FULL: ['PUSH', 'IN_APP'],
  FACILITY_FULL: ['PUSH', 'IN_APP'],
  CASH_MISMATCH: ['PUSH', 'IN_APP'],
  // Phase 13 security alerts - SMS matters here specifically because the account may be
  // locked/inaccessible in-app right when the user most needs to see this.
  SECURITY_ACCOUNT_LOCKED: ['PUSH', 'SMS', 'IN_APP'],
  SECURITY_NEW_DEVICE_LOGIN: ['PUSH', 'SMS', 'IN_APP'],
  SHIFT_NOT_CLOSED: ['PUSH', 'IN_APP'],
  // Admin-initiated broadcasts (admin/notifications "New Announcement" composer) - IN_APP
  // always, plus PUSH the same way every other type here gets it (mocked - see send()'s
  // "FCM PUSH sent" console.log; no real Firebase Cloud Messaging is wired up anywhere
  // in this codebase yet).
  SYSTEM_ANNOUNCEMENT: ['PUSH', 'IN_APP'],
  PROMOTION: ['PUSH', 'IN_APP'],
};

export class NotificationService {
  /**
   * Central event-driven notification delivery mechanism.
   * Dispatches across Push, SMS (with plain-text numeric code fallback), and In-App persistence.
   */
  static async send(input: SendNotificationInput) {
    const category = NOTIFICATION_CATEGORY_BY_TYPE[input.type];
    if (category) {
      const prefs = await prisma.notificationPreference.findUnique({ where: { userId: input.userId } });
      // No row yet means every category is still at its true default (see the model's
      // doc comment in schema.prisma) - only an explicit false actually suppresses this.
      if (prefs && !prefs[category]) {
        return null;
      }
    }

    const channels = input.channels ?? DEFAULT_CHANNEL_REGISTRY[input.type] ?? ['IN_APP'];
    const payload = input.payload ?? {};

    // 1. In-App Persistence
    let notification = null;
    if (channels.includes('IN_APP')) {
      notification = await prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          title: input.title,
          body: input.body,
          payload,
          channels,
        },
      });
    }

    // 2. Push Notification Dispatch (FCM mock / logger)
    if (channels.includes('PUSH')) {
      // FCM dispatch logger
      console.log(`[NotificationService] FCM PUSH sent to user ${input.userId}: ${input.title}`);
    }

    // 3. SMS Dispatch (Local SMS Gateway with plain-text numeric code fallback for low-connectivity)
    if (channels.includes('SMS')) {
      const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { phone: true } });
      if (user?.phone) {
        // Plain text SMS formatting
        const plainTextBody = payload.numericCode
          ? `${input.body} Check-in Code: ${payload.numericCode}`
          : input.body;
        console.log(`[NotificationService] SMS sent to ${user.phone}: ${plainTextBody}`);
      }
    }

    return notification;
  }

  /**
   * Every lifecycle event below (booking confirmed, payment settled, overstay, ...) calls
   * this instead of send() directly - a notification failing must never fail or roll back
   * the underlying booking/payment/session operation it's reporting on, so the error is
   * swallowed and logged rather than propagated.
   */
  static async sendSafe(input: SendNotificationInput): Promise<void> {
    try {
      await NotificationService.send(input);
    } catch (err) {
      logger.error({ err, type: input.type, userId: input.userId }, 'Failed to send notification');
    }
  }

  static async getUserNotifications(userId: string, query: ListNotificationsQuery) {
    const where: any = { userId };
    if (query.unreadOnly) {
      where.readAt = null;
    }

    const [notifications, total, unreadCount] = await prisma.$transaction([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, readAt: null } }),
    ]);

    return { notifications, total, unreadCount, page: query.page, pageSize: query.pageSize };
  }

  static async markAsRead(notificationId: string, userId: string) {
    const notification = await prisma.notification.findUnique({ where: { id: notificationId } });
    if (!notification) {
      throw new AppError('Notification not found', 404);
    }
    if (notification.userId !== userId) {
      throw new AppError('Forbidden: Cannot modify another user\'s notification', 403);
    }

    return await prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  }

  static async markAllAsRead(userId: string) {
    return await prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  /** Self-service "Notification Preferences" screen - a missing row reads as all-true. */
  static async getPreferences(userId: string) {
    return (
      (await prisma.notificationPreference.findUnique({ where: { userId } })) ?? {
        userId,
        reservationConfirmations: true,
        reservationReminders: true,
        reservationChanges: true,
        paymentConfirmations: true,
        parkingVehicleAlerts: true,
        promotionsOffers: true,
        systemAnnouncements: true,
      }
    );
  }

  static async updatePreferences(userId: string, data: UpdateNotificationPreferencesInput) {
    return prisma.notificationPreference.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data },
    });
  }

  /**
   * Admin-initiated System Announcement / Promotion broadcast (admin/notifications "New
   * Announcement" composer). Targets a single user, or every DRIVER when targetUserId is
   * omitted - fans out through sendSafe so one failed send (e.g. a mid-broadcast DB
   * hiccup for a single recipient) never aborts the rest of the batch.
   */
  static async broadcast(admin: { id: string; role: Role }, data: BroadcastNotificationInput, req: Request) {
    const targetUserIds = data.targetUserId
      ? [data.targetUserId]
      : (await prisma.user.findMany({ where: { role: Role.DRIVER }, select: { id: true } })).map((u) => u.id);

    if (data.targetUserId) {
      const exists = await prisma.user.findUnique({ where: { id: data.targetUserId }, select: { id: true } });
      if (!exists) {
        throw new AppError('Target user not found', 404);
      }
    }

    await Promise.all(
      targetUserIds.map((userId) =>
        NotificationService.sendSafe({
          userId,
          type: data.type,
          title: data.title,
          body: data.body,
        }),
      ),
    );

    await AuditLogger.record({
      actor: admin,
      action: 'notification.broadcast',
      entityType: 'Notification',
      metadata: { type: data.type, title: data.title, targetUserId: data.targetUserId ?? null, recipientCount: targetUserIds.length },
      req,
    });

    return { recipientCount: targetUserIds.length };
  }
}
