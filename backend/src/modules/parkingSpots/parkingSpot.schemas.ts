import { z } from 'zod';
import { SpotStatus } from '@prisma/client';

export const createParkingSpotSchema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(2000).optional(),
  address: z.string().trim().min(3).max(255),
  city: z.string().trim().min(1).max(100),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  pricePerHour: z.number().positive().max(10000),
  totalSlots: z.number().int().positive().max(10000),
  photos: z.array(z.string().url()).max(10).optional(),
});

export type CreateParkingSpotInput = z.infer<typeof createParkingSpotSchema>;

export const rejectParkingSpotSchema = z.object({
  reason: z.string().trim().min(3).max(500),
});

export type RejectParkingSpotInput = z.infer<typeof rejectParkingSpotSchema>;

export const listParkingSpotsQuerySchema = z.object({
  status: z.nativeEnum(SpotStatus).optional(),
});

export type ListParkingSpotsQuery = z.infer<typeof listParkingSpotsQuerySchema>;
