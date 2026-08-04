import { Request, Response } from 'express';
import { FacilityStatus } from '@prisma/client';
import * as facilitiesService from './facilities.service';
import * as capacityService from '../capacity/capacity.service';
import { AppError } from '../../lib/errors';
import { SearchFacilitiesQuery } from './facilities.schemas';

export async function createFacilityHandler(req: Request, res: Response) {
  const facility = await facilitiesService.createFacility(req.user!, req.body, req);
  res.status(201).json({ facility });
}

export async function listFacilitiesHandler(req: Request, res: Response) {
  const { status, city } = req.query as { status?: FacilityStatus; city?: string };
  const user = req.user ? { id: req.user.id, role: req.user.role, companyId: req.user.companyId } : undefined;
  const facilities = await facilitiesService.listFacilities(user, { status, city });
  res.json({ facilities });
}

export async function searchFacilitiesHandler(req: Request, res: Response) {
  const facilities = await facilitiesService.searchFacilities(req.query as unknown as SearchFacilitiesQuery);
  res.json({ facilities });
}

export async function getFacilityHandler(req: Request, res: Response) {
  const facility = await facilitiesService.getFacilityById(req.params.id);
  res.json({ facility });
}

export async function uploadEntrancePhotoHandler(req: Request, res: Response) {
  if (!req.file) {
    throw new AppError('A photo file is required (field name "photo")', 400);
  }
  const result = await facilitiesService.addEntrancePhoto(req.params.id, req.user!, req.file, req);
  res.status(201).json(result);
}

export async function uploadFacilityPhotoHandler(req: Request, res: Response) {
  if (!req.file) {
    throw new AppError('A photo file is required (field name "photo")', 400);
  }
  const result = await facilitiesService.addFacilityPhoto(req.params.id, req.user!, req.file, req);
  res.status(201).json(result);
}

export async function updateFacilityHandler(req: Request, res: Response) {
  const facility = await facilitiesService.updateFacility(req.params.id, req.user!, req.body, req);
  res.json({ facility });
}

export async function updateFacilityStatusHandler(req: Request, res: Response) {
  const facility = await facilitiesService.updateFacilityStatus(req.params.id, req.user!, req.body, req);
  res.json({ facility });
}

export async function notifyAffectedCustomersHandler(req: Request, res: Response) {
  const result = await facilitiesService.notifyAffectedCustomers(req.params.id, req.user!, req);
  res.json(result);
}

export async function getFacilityCapacityHandler(req: Request, res: Response) {
  const capacity = await capacityService.getFacilityCapacity(req.params.id);
  res.json({ capacity });
}

export async function occupyWalkinHandler(req: Request, res: Response) {
  await capacityService.occupyWalkin(req.params.id, req.user ?? null, req);
  const capacity = await capacityService.getFacilityCapacity(req.params.id);
  res.json({ message: 'Walk-in space occupied successfully', capacity });
}

export async function releaseWalkinHandler(req: Request, res: Response) {
  await capacityService.releaseWalkin(req.params.id, req.user ?? null, req);
  const capacity = await capacityService.getFacilityCapacity(req.params.id);
  res.json({ message: 'Walk-in space released successfully', capacity });
}

export async function reserveSpaceHandler(req: Request, res: Response) {
  await capacityService.reserveSpace(req.params.id, req.user ?? null, req);
  const capacity = await capacityService.getFacilityCapacity(req.params.id);
  res.json({ message: 'Reservable space reserved successfully', capacity });
}

export async function releaseSpaceHandler(req: Request, res: Response) {
  await capacityService.releaseSpace(req.params.id, req.user ?? null, req);
  const capacity = await capacityService.getFacilityCapacity(req.params.id);
  res.json({ message: 'Reservable space released successfully', capacity });
}
