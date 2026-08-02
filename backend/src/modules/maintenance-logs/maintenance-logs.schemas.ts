import { z } from 'zod';

export const createMaintenanceLogSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().max(2000).optional(),
});

export const resolveMaintenanceLogSchema = z.object({
  resolutionNotes: z.string().min(3).max(2000),
});

export const setMaintenanceStatusSchema = z.object({
  status: z.enum(['OPEN', 'IN_PROGRESS']),
});

export type CreateMaintenanceLogInput = z.infer<typeof createMaintenanceLogSchema>;
export type ResolveMaintenanceLogInput = z.infer<typeof resolveMaintenanceLogSchema>;
export type SetMaintenanceStatusInput = z.infer<typeof setMaintenanceStatusSchema>;
