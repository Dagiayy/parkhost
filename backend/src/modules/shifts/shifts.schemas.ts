import { z } from 'zod';
import { ShiftStatus } from '@prisma/client';

export const startShiftSchema = z.object({
  facilityId: z.string().uuid(),
  openingCashBalance: z.number().nonnegative().optional().default(0),
});

export const endShiftSchema = z.object({
  closingCashBalance: z.number().nonnegative(),
});

export type StartShiftInput = z.infer<typeof startShiftSchema>;
export type EndShiftInput = z.infer<typeof endShiftSchema>;

// Platform-wide cash reconciliation view (CLAUDE.md's Financial Management page) -
// dateFrom/dateTo filter on Shift.startedAt.
export const listAdminShiftsQuerySchema = z.object({
  facilityId: z.string().uuid().optional(),
  status: z.nativeEnum(ShiftStatus).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(50),
});

export type ListAdminShiftsQuery = z.infer<typeof listAdminShiftsQuerySchema>;
