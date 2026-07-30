import { Request, Response, NextFunction } from 'express';
import { createReview, listFacilityReviews, replyToReview } from './reviews.service';
import { createReviewSchema, replyToReviewSchema, listFacilityReviewsQuerySchema } from './reviews.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function createReviewHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createReviewSchema.parse(req.body);
    const result = await createReview(req.params.id, validated, actorFromReq(req), req);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function listFacilityReviewsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = listFacilityReviewsQuerySchema.parse(req.query);
    const result = await listFacilityReviews(req.params.id, validated);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function replyToReviewHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = replyToReviewSchema.parse(req.body);
    const result = await replyToReview(req.params.id, validated, actorFromReq(req), req);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
