import { z } from 'zod';
import { Language } from '@prisma/client';

export const updateDriverProfileSchema = z.object({
  preferredLanguage: z.nativeEnum(Language).optional(),
  emergencyContactName: z.string().trim().min(1).max(100).nullable().optional(),
  emergencyContactPhone: z.string().trim().min(1).max(30).nullable().optional(),
});

export type UpdateDriverProfileInput = z.infer<typeof updateDriverProfileSchema>;
