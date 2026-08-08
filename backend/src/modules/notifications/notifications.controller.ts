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

export async function getNotificationPreferencesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const preferences = await NotificationService.getPreferences(req.user!.id);
    res.json({ preferences });
  } catch (error) {
    next(error);
  }
}

export async function updateNotificationPreferencesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const preferences = await NotificationService.updatePreferences(req.user!.id, req.body);
    res.json({ preferences });
  } catch (error) {
    next(error);
  }
}

export async function broadcastNotificationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await NotificationService.broadcast(req.user!, req.body, req);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}
