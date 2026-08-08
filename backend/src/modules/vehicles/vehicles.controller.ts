import { Request, Response } from 'express';
import { VehicleVerificationStatus } from '@prisma/client';
import * as vehiclesService from './vehicles.service';

const VERIFICATION_STATUSES: VehicleVerificationStatus[] = ['PENDING', 'VERIFIED', 'REJECTED'];

export async function createVehicleHandler(req: Request, res: Response) {
  const vehicle = await vehiclesService.createVehicle(req.user!, req.body, req);
  res.status(201).json({ vehicle });
}

export async function listVehiclesHandler(req: Request, res: Response) {
  const vehicles = await vehiclesService.listDriverVehicles(req.user!.id);
  res.json({ vehicles });
}

export async function updateVehicleHandler(req: Request, res: Response) {
  const vehicle = await vehiclesService.updateVehicle(req.user!, req.params.id, req.body, req);
  res.json({ vehicle });
}

export async function deleteVehicleHandler(req: Request, res: Response) {
  await vehiclesService.deleteVehicle(req.user!, req.params.id, req);
  res.status(204).send();
}

export async function setDefaultVehicleHandler(req: Request, res: Response) {
  const vehicle = await vehiclesService.setDefaultVehicle(req.user!, req.params.id, req);
  res.json({ vehicle });
}

export async function listVehiclesAdminHandler(req: Request, res: Response) {
  const statusParam = req.query.verificationStatus as string | undefined;
  const verificationStatus = statusParam && VERIFICATION_STATUSES.includes(statusParam as VehicleVerificationStatus)
    ? (statusParam as VehicleVerificationStatus)
    : undefined;
  const vehicles = await vehiclesService.listVehiclesForAdmin(verificationStatus ? { verificationStatus } : undefined);
  res.json({ vehicles });
}

export async function updateVehicleVerificationHandler(req: Request, res: Response) {
  const vehicle = await vehiclesService.updateVehicleVerification(req.params.id, req.user!, req.body, req);
  res.json({ vehicle });
}
