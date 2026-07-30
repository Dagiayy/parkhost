import { Request, Response, NextFunction } from 'express';
import { checkInByCode, checkInByPlate, checkInByPhone, registerWalkIn, checkOutSession, listFacilitySessions } from './sessions.service';
import { checkInByCodeSchema, checkInByPlateSchema, checkInByPhoneSchema, walkInRegistrationSchema, checkOutSessionSchema } from './sessions.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function checkInByCodeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = checkInByCodeSchema.parse(req.body);
    const session = await checkInByCode(actorFromReq(req), validated, req);
    res.status(201).json({ message: 'Checked in successfully', session });
  } catch (error) {
    next(error);
  }
}

export async function checkInByPlateHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = checkInByPlateSchema.parse(req.body);
    const session = await checkInByPlate(actorFromReq(req), validated, req);
    res.status(201).json({ message: 'Checked in successfully', session });
  } catch (error) {
    next(error);
  }
}

export async function checkInByPhoneHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = checkInByPhoneSchema.parse(req.body);
    const session = await checkInByPhone(actorFromReq(req), validated, req);
    res.status(201).json({ message: 'Checked in successfully', session });
  } catch (error) {
    next(error);
  }
}

export async function walkInRegistrationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = walkInRegistrationSchema.parse(req.body);
    const session = await registerWalkIn(actorFromReq(req), validated, req);
    res.status(201).json({ message: 'Walk-in registered successfully', session });
  } catch (error) {
    next(error);
  }
}

export async function checkOutSessionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = checkOutSessionSchema.parse(req.body);
    const session = await checkOutSession(req.params.id, actorFromReq(req), validated, req);
    res.json({ message: 'Checked out successfully', session });
  } catch (error) {
    next(error);
  }
}

export async function listFacilitySessionsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const sessions = await listFacilitySessions(req.params.facilityId, actorFromReq(req));
    res.json({ sessions });
  } catch (error) {
    next(error);
  }
}
