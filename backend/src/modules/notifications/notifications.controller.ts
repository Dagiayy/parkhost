import { Request, Response, NextFunction } from 'express';
import { NotificationService } from './notifications.service';
import { listNotificationsQuerySchema } from './notifications.schemas';

export async function listNotificationsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listNotificationsQuerySchema.parse(req.query);
    const result = await NotificationService.getUserNotifications(req.user!.id, validated);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function markNotificationReadHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await NotificationService.markAsRead(req.params.id, req.user!.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsReadHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await NotificationService.markAllAsRead(req.user!.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
