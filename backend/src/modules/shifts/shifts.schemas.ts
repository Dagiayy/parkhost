import { z } from 'zod';

export const startShiftSchema = z.object({
  facilityId: z.string().uuid(),
  openingCashBalance: z.number().nonnegative().optional().default(0),
});

export const endShiftSchema = z.object({
  closingCashBalance: z.number().nonnegative(),
});

export type StartShiftInput = z.infer<typeof startShiftSchema>;
export type EndShiftInput = z.infer<typeof endShiftSchema>;
