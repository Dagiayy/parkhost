import { Request, Response } from 'express';
import * as auditService from './audit.service';
import { ListAuditLogsQuery } from './audit.schemas';

export async function listAuditLogsHandler(req: Request, res: Response) {
  const result = await auditService.listAuditLogs(req.query as unknown as ListAuditLogsQuery);
  res.json(result);
}
