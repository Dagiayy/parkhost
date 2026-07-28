import { Request, Response } from 'express';
import * as driversService from './drivers.service';

export async function updateDriverProfileHandler(req: Request, res: Response) {
  const user = await driversService.updateDriverProfile(req.user!, req.body, req);
  res.json({ user });
}
