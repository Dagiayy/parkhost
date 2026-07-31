import { z } from 'zod';

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1).max(2000).optional(),
});

export const replyToReviewSchema = z.object({
  reply: z.string().min(1).max(2000),
});

export const listFacilityReviewsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ReplyToReviewInput = z.infer<typeof replyToReviewSchema>;
export type ListFacilityReviewsQuery = z.infer<typeof listFacilityReviewsQuerySchema>;
