import { Router } from 'express';
import { Role } from '@prisma/client';
import { requireAuth, requireRole } from '../../middleware/auth';
import { validateBody } from '../../middleware/validate';
import { idempotent } from '../../middleware/idempotency';
import {
  broadcastNotificationHandler,
  getNotificationPreferencesHandler,
  listNotificationsHandler,
  markAllNotificationsReadHandler,
  markNotificationReadHandler,
  updateNotificationPreferencesHandler,
} from './notifications.controller';
import { broadcastNotificationSchema, updateNotificationPreferencesSchema } from './notifications.schemas';

export const notificationsRouter = Router();

// In-app notification center for all 4 client apps
notificationsRouter.get(
  '/notifications',
  requireAuth,
  listNotificationsHandler,
);

notificationsRouter.post(
  '/notifications/:id/read',
  requireAuth,
  markNotificationReadHandler,
);

notificationsRouter.post(
  '/notifications/read-all',
  requireAuth,
  markAllNotificationsReadHandler,
);

// Self-service "Settings -> Notification Preferences" - scoped to the caller's own row,
// no admin permission needed.
notificationsRouter.get(
  '/notifications/preferences',
  requireAuth,
  getNotificationPreferencesHandler,
);

notificationsRouter.patch(
  '/notifications/preferences',
  requireAuth,
  idempotent(),
  validateBody(updateNotificationPreferencesSchema),
  updateNotificationPreferencesHandler,
);

// Admin "New Announcement" composer (System Announcement / Promotion) - SUPPORT_AGENT
// included since this is driver-facing communication, the same kind of work as
// disputes/incidents, not an operator-approval or financial action (mirrors the
// vehicle verification queue's role set).
notificationsRouter.post(
  '/admin/notifications/broadcast',
  requireAuth,
  requireRole(Role.SUPER_ADMIN, Role.OPS_ADMIN, Role.SUPPORT_AGENT),
  idempotent(),
  validateBody(broadcastNotificationSchema),
  broadcastNotificationHandler,
);
