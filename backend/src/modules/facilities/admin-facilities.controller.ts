import { Request, Response, NextFunction } from 'express';
import { getFacilityAttendants, getFacilitySettlement, getFacilityUpcomingArrivals, getFacilityBusyPeriods } from './admin-facilities.service';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function getFacilityAttendantsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const attendants = await getFacilityAttendants(req.params.id, actorFromReq(req));
    res.json({ attendants });
  } catch (error) {
    next(error);
  }
}

export async function getFacilitySettlementHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getFacilitySettlement(req.params.id, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getFacilityUpcomingArrivalsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const arrivals = await getFacilityUpcomingArrivals(req.params.id, actorFromReq(req));
    res.json({ arrivals });
  } catch (error) {
    next(error);
  }
}

export async function getFacilityBusyPeriodsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getFacilityBusyPeriods(req.params.id, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}
