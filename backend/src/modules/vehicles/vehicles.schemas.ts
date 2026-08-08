import { z } from 'zod';
import { VehicleType, VehicleVerificationStatus } from '@prisma/client';

// Uppercased so "aa-12345" and "AA-12345" are treated as the same plate for the
// per-driver uniqueness check (vehicles.service.ts) instead of silently allowing
// duplicate entries that only differ by case.
const plateNumberSchema = z
  .string()
  .trim()
  .min(1)
  .max(20)
  .transform((v) => v.toUpperCase());

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const createVehicleSchema = z.object({
  plateNumber: plateNumberSchema,
  vehicleType: z.nativeEnum(VehicleType),
  model: optionalTrimmed(60),
  color: optionalTrimmed(30),
  // A driver's very first vehicle always becomes their default regardless of this flag
  // (see vehicles.service.ts::createVehicle) - this only matters for subsequent adds.
  isDefault: z.boolean().optional().default(false),
});

export type CreateVehicleInput = z.infer<typeof createVehicleSchema>;

export const updateVehicleSchema = z.object({
  plateNumber: plateNumberSchema.optional(),
  vehicleType: z.nativeEnum(VehicleType).optional(),
  model: optionalTrimmed(60),
  color: optionalTrimmed(30),
});

export type UpdateVehicleInput = z.infer<typeof updateVehicleSchema>;

// Admin/support verification queue - no rejection-reason field (unlike
// CompanyVerificationStatus's updateCompanyVerificationSchema) since this stays a
// simple badge in the driver app for now, not a document-review workflow.
export const updateVehicleVerificationSchema = z.object({
  verificationStatus: z.nativeEnum(VehicleVerificationStatus),
});

export type UpdateVehicleVerificationInput = z.infer<typeof updateVehicleVerificationSchema>;
