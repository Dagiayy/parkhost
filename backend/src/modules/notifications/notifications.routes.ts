import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import {
  listNotificationsHandler,
  markNotificationReadHandler,
  markAllNotificationsReadHandler,
} from './notifications.controller';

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
