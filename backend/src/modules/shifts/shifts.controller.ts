import { Request, Response, NextFunction } from 'express';
import { startShift, endShift, listFacilityShifts, listAdminShifts } from './shifts.service';
import { startShiftSchema, endShiftSchema, listAdminShiftsQuerySchema } from './shifts.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function startShiftHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = startShiftSchema.parse(req.body);
    const shift = await startShift(req.user!.id, validated, req);
    res.status(201).json({ shift });
  } catch (error) {
    next(error);
  }
}

export async function endShiftHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = endShiftSchema.parse(req.body);
    const shift = await endShift(req.params.id, actorFromReq(req), validated, req);
    res.json({ shift });
  } catch (error) {
    next(error);
  }
}

export async function listFacilityShiftsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await listFacilityShifts(req.params.id, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function listAdminShiftsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listAdminShiftsQuerySchema.parse(req.query);
    const result = await listAdminShifts(validated);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
