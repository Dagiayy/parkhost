import { Request, Response, NextFunction } from 'express';
import { processBatchOfflineSync, getOfflineCache } from './sync.service';
import { batchSyncSchema } from './sync.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function batchSyncHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = batchSyncSchema.parse(req.body);
    const result = await processBatchOfflineSync(validated, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function getOfflineCacheHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getOfflineCache(req.params.facilityId, actorFromReq(req));
    res.json(result);
  } catch (error) {
    next(error);
  }
}
