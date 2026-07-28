import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler';
import { serveLocalObjectHandler } from './storage.controller';

export const storageRouter = Router();

// Wildcard, not a named param: object keys contain slashes (prefix/ownerId/uuid-filename).
storageRouter.get('/storage/local-objects/*', asyncHandler(serveLocalObjectHandler));
