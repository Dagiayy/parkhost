import { z } from 'zod';
import { CompanyStatus } from '@prisma/client';

export const listCompaniesQuerySchema = z.object({
  status: z.nativeEnum(CompanyStatus).optional(),
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type ListCompaniesQuery = z.infer<typeof listCompaniesQuerySchema>;

export const updateCompanyStatusSchema = z.object({
  status: z.nativeEnum(CompanyStatus),
});

export type UpdateCompanyStatusInput = z.infer<typeof updateCompanyStatusSchema>;
