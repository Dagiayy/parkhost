import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { runWithLogContext } from '../lib/logContext';

const REQUEST_ID_HEADER = 'x-request-id';

/**
 * Must run before pinoHttp and before every route - establishes the AsyncLocalStorage
 * scope that requireAuth (actor_id/company_id) and capacity.service.ts (facility_id)
 * add to later. Reuses an inbound X-Request-Id if the caller (a gateway, another
 * service, a mobile client's own retry logic) already generated one, so a single
 * logical request keeps the same id across hops instead of getting a new one per hop.
 */
export function requestContext(req: Request, res: Response, next: NextFunction) {
  const requestId = req.get(REQUEST_ID_HEADER) ?? randomUUID();
  res.setHeader('X-Request-Id', requestId);
  runWithLogContext({ requestId }, () => next());
}
