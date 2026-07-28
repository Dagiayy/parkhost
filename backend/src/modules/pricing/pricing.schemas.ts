import { z } from 'zod';

// hourlyRate and overstayChargePerHour are the only fields required on every write -
// every other field is a true partial-patch (undefined = keep whatever's already in the
// row, or a documented default on first create - see pricing.service.ts's
// PRICING_DEFAULTS). No zod .default() here on purpose: an earlier version defaulted
// cancellationFee/minBookingMinutes/maxBookingMinutes/platformCommissionRate at the
// schema layer, which meant an admin PATCHing just hourlyRate silently reset
// cancellationFee back to 0 - caught via smoke testing before this ever reached a real
// facility. Cross-field min/max consistency is checked in the service instead of here,
// since it has to account for whichever of the two the caller *didn't* send this time.
export const upsertFacilityPricingSchema = z.object({
  hourlyRate: z.number().positive(),
  dailyRate: z.number().positive().nullable().optional(),
  overnightRate: z.number().positive().nullable().optional(),
  minBookingMinutes: z.number().int().positive().optional(),
  maxBookingMinutes: z.number().int().positive().optional(),
  cancellationFee: z.number().nonnegative().optional(),
  overstayChargePerHour: z.number().nonnegative(),
  platformCommissionRate: z.number().min(0).max(1).optional(),
});

export type UpsertFacilityPricingInput = z.infer<typeof upsertFacilityPricingSchema>;

export const priceQuoteQuerySchema = z
  .object({
    arrivalAt: z.coerce.date(),
    departureAt: z.coerce.date(),
  })
  .refine((data) => data.departureAt > data.arrivalAt, {
    message: 'departureAt must be after arrivalAt',
    path: ['departureAt'],
  });

export type PriceQuoteQuery = z.infer<typeof priceQuoteQuerySchema>;

// Phase 5b: a manager's proposed change - same partial-patch shape as the direct-write
// endpoint (upsertFacilityPricingSchema), since approval replays it through the exact
// same upsertFacilityPricing() merge logic. `note` is an optional free-text
// justification ("competitor dropped their rate", "low season") for the admin reviewing it.
export const createPriceChangeRequestSchema = z.object({
  changes: upsertFacilityPricingSchema,
  note: z.string().trim().max(500).optional(),
});

export type CreatePriceChangeRequestInput = z.infer<typeof createPriceChangeRequestSchema>;

export const reviewPriceChangeRequestSchema = z
  .object({
    status: z.enum(['APPROVED', 'REJECTED']),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .refine((data) => data.status !== 'REJECTED' || !!data.rejectionReason, {
    message: 'rejectionReason is required when rejecting a request',
    path: ['rejectionReason'],
  });

export type ReviewPriceChangeRequestInput = z.infer<typeof reviewPriceChangeRequestSchema>;

export const listPriceChangeRequestsQuerySchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type ListPriceChangeRequestsQuery = z.infer<typeof listPriceChangeRequestsQuerySchema>;
