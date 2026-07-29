import { z } from 'zod';

// All read-only report queries share this shape: a date range (defaults to the trailing
// 30 days), optional facility/company narrowing, and an optional CSV export flag. Reports
// read from DailyFacilityStats (populated once nightly - see dailyStatsAggregation.job.ts),
// so `endDate` in practice only ever reflects data through yesterday.
export const reportQuerySchema = z.object({
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  facilityId: z.string().uuid().optional(),
  format: z.enum(['json', 'csv']).optional().default('json'),
});

export type ReportQuery = z.infer<typeof reportQuerySchema>;

export const shiftReportQuerySchema = z.object({
  date: z.coerce.date().optional(),
  format: z.enum(['json', 'csv']).optional().default('json'),
});

export type ShiftReportQuery = z.infer<typeof shiftReportQuerySchema>;

export const reconciliationQuerySchema = z.object({
  date: z.coerce.date().optional(),
  format: z.enum(['json', 'csv']).optional().default('json'),
});

export type ReconciliationQuery = z.infer<typeof reconciliationQuerySchema>;
