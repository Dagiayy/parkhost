import { z } from 'zod';

export const updateCompanyStatusSchema = z.object({
  status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED']),
  commissionRate: z.number().min(0).max(1).optional(),
});

// Shared by createCompanySchema and updateCompanyDetailsSchema - the onboarding spec's
// §1/§2/§4 fields beyond what the original Company model already had.
const companyProfileFields = {
  entityType: z.enum(['COMPANY', 'INDIVIDUAL']).optional(),
  tradeLicenseNumber: z.string().min(1).max(100).optional(),
  tinNumber: z.string().min(1).max(100).optional(),
  dateOfEstablishment: z.string().datetime().or(z.string().date()).optional(),
  addressCity: z.string().min(1).max(100).optional(),
  addressSubCity: z.string().min(1).max(100).optional(),
  addressWoreda: z.string().min(1).max(100).optional(),
  addressKebele: z.string().min(1).max(100).optional(),
  addressStreet: z.string().min(1).max(200).optional(),
  preferredSettlementMethod: z.enum(['BANK_TRANSFER', 'MOBILE_MONEY']).optional(),
  settlementCycle: z.enum(['DAILY', 'WEEKLY', 'BIWEEKLY', 'MONTHLY']).optional(),
};

export const updateCompanyDetailsSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  licenseDocs: z.array(z.string().url()).optional(),
  contractDocs: z.array(z.string().url()).optional(),
  settlementBankDetails: z.record(z.unknown()).optional(),
  settlementMobileMoney: z.record(z.unknown()).optional(),
  ...companyProfileFields,
});

// Admin-initiated creation (companies.service.ts::createCompanyByAdmin) - deliberately
// has no ownerId/password field, same reasoning as CreateAttendantInput: the initial
// COMPANY_ADMIN login is always server-generated, never client-supplied.
export const createCompanySchema = z.object({
  name: z.string().min(2).max(100),
  ownerName: z.string().min(2).max(100),
  ownerEmail: z.string().email(),
  ownerPhone: z.string().min(7).max(20).optional(),
  commissionRate: z.number().min(0).max(1).optional(),
  ...companyProfileFields,
});

export const updateCompanyVerificationSchema = z
  .object({
    verificationStatus: z.enum(['PENDING_REVIEW', 'VERIFIED', 'REJECTED']),
    rejectionReason: z.string().min(1).max(1000).optional(),
  })
  .refine((data) => data.verificationStatus !== 'REJECTED' || !!data.rejectionReason, {
    message: 'rejectionReason is required when verificationStatus is REJECTED',
    path: ['rejectionReason'],
  });

export const uploadCompanyDocumentSchema = z.object({
  type: z.enum(['TRADE_LICENSE', 'LEGAL_REPRESENTATIVE_ID', 'TAX_CLEARANCE', 'OPERATING_AGREEMENT']),
  expiresAt: z.string().datetime().or(z.string().date()).optional(),
});

export type UpdateCompanyDetailsInput = z.infer<typeof updateCompanyDetailsSchema>;
export type UpdateCompanyStatusInput = z.infer<typeof updateCompanyStatusSchema>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyVerificationInput = z.infer<typeof updateCompanyVerificationSchema>;
export type UploadCompanyDocumentInput = z.infer<typeof uploadCompanyDocumentSchema>;
