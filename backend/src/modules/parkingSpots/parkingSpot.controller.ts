import { Request, Response } from 'express';
import { SpotStatus } from '@prisma/client';
import { AppError } from '../../lib/errors';
import * as parkingSpotService from './parkingSpot.service';

export async function createSpotHandler(req: Request, res: Response) {
  if (!req.user!.companyId) {
    throw new AppError('Your provider account has no company on record', 409);
  }
  const spot = await parkingSpotService.createParkingSpot(req.user!, req.user!.companyId, req.body, req);
  res.status(201).json({ spot });
}

export async function listMySpotsHandler(req: Request, res: Response) {
  const spots = await parkingSpotService.listSpotsForProvider(req.user!.id);
  res.json({ spots });
}

export async function uploadEntrancePhotoHandler(req: Request, res: Response) {
  if (!req.file) {
    throw new AppError('No photo file provided (field name: "photo")', 400);
  }
  if (!req.user!.companyId) {
    throw new AppError('Your provider account has no company on record', 409);
  }
  const result = await parkingSpotService.addEntrancePhoto(req.params.id, req.user!, req.user!.companyId, req.file, req);
  res.status(201).json(result);
}

export async function listSpotsForAdminHandler(req: Request, res: Response) {
  const { status } = req.query as { status?: SpotStatus };
  const spots = await parkingSpotService.listSpotsForAdmin(status);
  res.json({ spots });
}

export async function getSpotForAdminHandler(req: Request, res: Response) {
  const spot = await parkingSpotService.getSpotForAdmin(req.params.id);
  res.json({ spot });
}

export async function approveSpotHandler(req: Request, res: Response) {
  const spot = await parkingSpotService.approveParkingSpot(req.params.id, req.user!, req);
  res.json({ spot });
}

export async function rejectSpotHandler(req: Request, res: Response) {
  const spot = await parkingSpotService.rejectParkingSpot(req.params.id, req.user!, req.body.reason, req);
  res.json({ spot });
}
