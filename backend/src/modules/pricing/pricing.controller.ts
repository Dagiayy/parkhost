import { Request, Response } from 'express';
import * as pricingService from './pricing.service';
import * as priceChangeRequestsService from './priceChangeRequests.service';
import { ListPriceChangeRequestsQuery, PriceQuoteQuery } from './pricing.schemas';

export async function getFacilityPricingHandler(req: Request, res: Response) {
  const pricing = await pricingService.getFacilityPricing(req.params.id, req.user!);
  res.json({ pricing });
}

export async function upsertFacilityPricingHandler(req: Request, res: Response) {
  const pricing = await pricingService.upsertFacilityPricing(req.params.id, req.user!, req.body, req);
  res.json({ pricing });
}

export async function getFacilityPriceQuoteHandler(req: Request, res: Response) {
  const { arrivalAt, departureAt } = req.query as unknown as PriceQuoteQuery;
  const quote = await pricingService.getFacilityPriceQuote(req.params.id, arrivalAt, departureAt);
  res.json({ quote });
}

export async function createPriceChangeRequestHandler(req: Request, res: Response) {
  const request = await priceChangeRequestsService.createPriceChangeRequest(req.user!, req.params.id, req.body, req);
  res.status(201).json({ request });
}

export async function listFacilityPriceChangeRequestsHandler(req: Request, res: Response) {
  const requests = await priceChangeRequestsService.listFacilityPriceChangeRequests(req.params.id, req.user!);
  res.json({ requests });
}

export async function listPriceChangeRequestsQueueHandler(req: Request, res: Response) {
  const result = await priceChangeRequestsService.listPriceChangeRequestsQueue(req.query as unknown as ListPriceChangeRequestsQuery);
  res.json(result);
}

export async function reviewPriceChangeRequestHandler(req: Request, res: Response) {
  const request = await priceChangeRequestsService.reviewPriceChangeRequest(req.params.id, req.user!, req.body, req);
  res.json({ request });
}
