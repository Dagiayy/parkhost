import { z } from 'zod';
import { PaymentMethod, PaymentStatus } from '@prisma/client';

// Generic across providers on purpose - only the mock provider exists today (see
// lib/payments), but this is the shape any real gateway's async settlement webhook
// would need to be adapted into before reaching handlePaymentWebhook. providerReference
// is how the matching PENDING Payment row gets found (see payments.service.ts::processPayment,
// which always sets it before the gateway call returns).
export const paymentWebhookSchema = z.object({
  providerReference: z.string().min(1),
  status: z.enum(['succeeded', 'failed']),
  reason: z.string().max(500).optional(),
});

export type PaymentWebhookInput = z.infer<typeof paymentWebhookSchema>;

export const listPaymentsQuerySchema = z.object({
  method: z.nativeEnum(PaymentMethod).optional(),
  status: z.nativeEnum(PaymentStatus).optional(),
  // Filtering by who recorded it is the practical shape of "shift reconciliation"
  // (Phase 7 extension) until a real Shift entity exists - an attendant's cash intake
  // for their own shift is exactly "payments where recordedById = me".
  recordedById: z.string().uuid().optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(50),
});

export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
