import { z } from 'zod';
import { VehicleType } from '@prisma/client';

// Uppercased so "aa-12345" and "AA-12345" are treated as the same plate for the
// per-driver uniqueness check (vehicles.service.ts) instead of silently allowing
// duplicate entries that only differ by case.
const plateNumberSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .transform((v) => v.toUpperCase());

export const createVehicleSchema = z.object({
  plateNumber: plateNumberSchema,
  vehicleType: z.nativeEnum(VehicleType),
  // A driver's very first vehicle always becomes their default regardless of this flag
  // (see vehicles.service.ts::createVehicle) - this only matters for subsequent adds.
  isDefault: z.boolean().optional().default(false),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;

export const updateVehicleSchema = z.object({
  plateNumber: plateNumberSchema.optional(),
  vehicleType: z.nativeEnum(VehicleType).optional(),
});

export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;
