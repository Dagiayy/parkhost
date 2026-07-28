import { z } from 'zod';

export const updateCompanyStatusSchema = z.object({
  status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED']),
  commissionRate: z.number().min(0).max(1).optional(),
});

export const updateCompanyDetailsSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  licenseDocs: z.array(z.string().url()).optional(),
  contractDocs: z.array(z.string().url()).optional(),
  settlementBankDetails: z.record(z.unknown()).optional(),
  settlementMobileMoney: z.record(z.unknown()).optional(),
});

export type UpdateCompanyDetailsInput = z.infer<typeof updateCompanyDetailsSchema>;
export type UpdateCompanyStatusInput = z.infer<typeof updateCompanyStatusSchema>;
