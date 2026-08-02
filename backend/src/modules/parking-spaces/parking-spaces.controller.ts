import { Request, Response, NextFunction } from 'express';
import {
  createParkingSpace,
  listParkingSpaces,
  updateParkingSpace,
  deactivateParkingSpace,
  getParkingSpaceDetail,
} from './parking-spaces.service';
import { createParkingSpaceSchema, updateParkingSpaceSchema } from './parking-spaces.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function createParkingSpaceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createParkingSpaceSchema.parse(req.body);
    const space = await createParkingSpace(req.params.id, actorFromReq(req), validated, req);
    res.status(201).json({ space });
  } catch (error) {
    next(error);
  }
}

export async function listParkingSpacesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const spaces = await listParkingSpaces(req.params.id, actorFromReq(req));
    res.json({ spaces });
  } catch (error) {
    next(error);
  }
}

export async function getParkingSpaceDetailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getParkingSpaceDetail(req.params.spaceId, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function updateParkingSpaceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = updateParkingSpaceSchema.parse(req.body);
    const space = await updateParkingSpace(req.params.spaceId, actorFromReq(req), validated, req);
    res.json({ space });
  } catch (error) {
    next(error);
  }
}

export async function deactivateParkingSpaceHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const space = await deactivateParkingSpace(req.params.spaceId, actorFromReq(req), req);
    res.json({ space });
  } catch (error) {
    next(error);
  }
}
