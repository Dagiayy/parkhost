import { z } from 'zod';

export const createFacilitySchema = z.object({
  companyId: z.string().uuid().optional(),
  name: z.string().min(2).max(120),
  description: z.string().optional(),
  address: z.string().min(2),
  city: z.string().min(2),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  landmarks: z.string().optional(),
  entranceLocations: z.record(z.unknown()).optional(),
  entrancePhotos: z.array(z.string().url()).optional().default([]),
  operatingHours: z.record(z.unknown()).optional(),
  acceptedVehicleTypes: z
    .array(z.enum(['MOTORCYCLE', 'SMALL_CAR', 'SEDAN', 'SUV', 'MINIBUS', 'DELIVERY']))
    .optional()
    .default(['SMALL_CAR', 'SEDAN', 'SUV']),
  securityInfo: z.record(z.unknown()).optional(),
  rules: z.string().optional(),
  totalCapacity: z.number().int().positive(),
  reservableCapacity: z.number().int().nonnegative(),
  walkinCapacity: z.number().int().nonnegative(),
  pricePerHour: z.number().positive(),
}).refine(
  (data) => data.reservableCapacity + data.walkinCapacity === data.totalCapacity,
  {
    message: 'reservableCapacity + walkinCapacity must equal totalCapacity',
    path: ['totalCapacity'],
  },
);

export const updateFacilitySchema = z.object({
  companyId: z.string().uuid().optional(),
  name: z.string().min(2).max(120).optional(),
  description: z.string().optional(),
  address: z.string().min(2).optional(),
  city: z.string().min(2).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  landmarks: z.string().optional(),
  entranceLocations: z.record(z.unknown()).optional(),
  entrancePhotos: z.array(z.string().url()).optional(),
  operatingHours: z.record(z.unknown()).optional(),
  acceptedVehicleTypes: z
    .array(z.enum(['MOTORCYCLE', 'SMALL_CAR', 'SEDAN', 'SUV', 'MINIBUS', 'DELIVERY']))
    .optional(),
  securityInfo: z.record(z.unknown()).optional(),
  rules: z.string().optional(),
  totalCapacity: z.number().int().positive().optional(),
  reservableCapacity: z.number().int().nonnegative().optional(),
  walkinCapacity: z.number().int().nonnegative().optional(),
  pricePerHour: z.number().positive().optional(),
});

export const updateFacilityStatusSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
  rejectionReason: z.string().optional(),
  operationalStatus: z.enum(['ACTIVE', 'FULL', 'CLOSED', 'MAINTENANCE']).optional(),
});
