import { Request, Response } from 'express';
import { SpotStatus } from '@prisma/client';
import * as parkingSpotService from './parkingSpot.service';

export async function createSpotHandler(req: Request, res: Response) {
  const spot = await parkingSpotService.createParkingSpot(req.user!.id, req.body);
  res.status(201).json({ spot });
}

export async function listMySpotsHandler(req: Request, res: Response) {
  const spots = await parkingSpotService.listSpotsForProvider(req.user!.id);
  res.json({ spots });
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
  const spot = await parkingSpotService.approveParkingSpot(req.params.id, req.user!.id, req);
  res.json({ spot });
}

export async function rejectSpotHandler(req: Request, res: Response) {
  const spot = await parkingSpotService.rejectParkingSpot(req.params.id, req.user!.id, req.body.reason, req);
  res.json({ spot });
}
