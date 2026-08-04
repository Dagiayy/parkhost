import { z } from 'zod';
import { PaymentMethod, PaymentStatus } from '@prisma/client';

export const paymentWebhookSchema = z.object({
  providerReference: z.string().min(1),
  status: z.enum(['succeeded', 'failed']),
  reason: z.string().max(500).optional(),
});

export type PaymentWebhookInput = z.infer<typeof paymentWebhookSchema>;

export const listPaymentsQuerySchema = z.object({
  method: z.nativeEnum(PaymentMethod).optional(),
  status: z.nativeEnum(PaymentStatus).optional(),
  recordedById: z.string().uuid().optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(50),
});

export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;

// Admin transaction ledger (CLAUDE.md's revenue-management page) - platform-wide, unlike
// listPaymentsQuerySchema above which is always scoped to one facility. dateFrom/dateTo
// filter on Payment.createdAt.
export const listAdminPaymentsQuerySchema = z.object({
  method: z.nativeEnum(PaymentMethod).optional(),
  status: z.nativeEnum(PaymentStatus).optional(),
  facilityId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(200).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(50),
});

export type ListAdminPaymentsQuery = z.infer<typeof listAdminPaymentsQuerySchema>;

export const createRefundSchema = z.object({
  paymentId: z.string().uuid(),
  amount: z.number().positive(),
  reason: z.string().min(3).max(500),
});

export const rejectRefundSchema = z.object({
  reason: z.string().min(3).max(500),
});

export const calculateSettlementSchema = z.object({
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
});

// Standalone cash-payment recording (Phase 10 spec: one of the 4 independently
// offline-queueable attendant actions - not only reachable via checkout).
export const recordCashPaymentSchema = z
  .object({
    bookingId: z.string().uuid().optional(),
    sessionId: z.string().uuid().optional(),
    amount: z.number().positive(),
    description: z.string().max(500).optional(),
  })
  .refine((data) => Boolean(data.bookingId) !== Boolean(data.sessionId), {
    message: 'Exactly one of bookingId or sessionId is required',
  });

export type RecordCashPaymentInput = z.infer<typeof recordCashPaymentSchema>;
