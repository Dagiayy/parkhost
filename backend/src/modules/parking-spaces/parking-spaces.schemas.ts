import { z } from 'zod';
import { ParkingSpaceCategory, ParkingSpaceStatus } from '@prisma/client';

export const createParkingSpaceSchema = z.object({
  spaceNumber: z.string().trim().min(1).max(20),
  floor: z.string().trim().max(50).optional(),
  zone: z.string().trim().max(50).optional(),
  isCovered: z.boolean().optional().default(false),
  category: z.nativeEnum(ParkingSpaceCategory).optional().default(ParkingSpaceCategory.STANDARD),
  maxHeightCm: z.number().int().positive().optional(),
  maxLengthCm: z.number().int().positive().optional(),
});

export const updateParkingSpaceSchema = z.object({
  spaceNumber: z.string().trim().min(1).max(20).optional(),
  floor: z.string().trim().max(50).optional(),
  zone: z.string().trim().max(50).optional(),
  isCovered: z.boolean().optional(),
  category: z.nativeEnum(ParkingSpaceCategory).optional(),
  maxHeightCm: z.number().int().positive().optional(),
  maxLengthCm: z.number().int().positive().optional(),
  // Manual override - e.g. marking a space UNAVAILABLE for maintenance. Never set to
  // OCCUPIED/AVAILABLE by hand while a session references it; that's session-driven.
  status: z.nativeEnum(ParkingSpaceStatus).optional(),
  isActive: z.boolean().optional(),
});

export type CreateParkingSpaceInput = z.infer<typeof createParkingSpaceSchema>;
export type UpdateParkingSpaceInput = z.infer<typeof updateParkingSpaceSchema>;
