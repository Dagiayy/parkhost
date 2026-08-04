import { Request, Response, NextFunction } from 'express';
import { createMaintenanceLog, listMaintenanceLogs, setMaintenanceLogStatus, resolveMaintenanceLog } from './maintenance-logs.service';
import { createMaintenanceLogSchema, setMaintenanceStatusSchema, resolveMaintenanceLogSchema } from './maintenance-logs.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function createMaintenanceLogHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createMaintenanceLogSchema.parse(req.body);
    const log = await createMaintenanceLog(req.params.id, actorFromReq(req), validated, req);
    res.status(201).json({ log });
  } catch (error) {
    next(error);
  }
}

export async function listMaintenanceLogsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const logs = await listMaintenanceLogs(req.params.id, actorFromReq(req));
    res.json({ logs });
  } catch (error) {
    next(error);
  }
}

export async function setMaintenanceLogStatusHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = setMaintenanceStatusSchema.parse(req.body);
    const log = await setMaintenanceLogStatus(req.params.logId, actorFromReq(req), validated, req);
    res.json({ log });
  } catch (error) {
    next(error);
  }
}

export async function resolveMaintenanceLogHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = resolveMaintenanceLogSchema.parse(req.body);
    const log = await resolveMaintenanceLog(req.params.logId, actorFromReq(req), validated, req);
    res.json({ log });
  } catch (error) {
    next(error);
  }
}
