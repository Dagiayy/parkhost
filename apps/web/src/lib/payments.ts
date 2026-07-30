import { apiFetch } from './api';

export type PaymentMethod = 'MOBILE_MONEY' | 'BANK' | 'CASH';
export type PaymentStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'REFUNDED';
export type RefundStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type SettlementStatus = 'PENDING' | 'SETTLED';

export interface Payment {
  id: string;
  bookingId?: string | null;
  sessionId?: string | null;
  method: PaymentMethod;
  amount: string;
  status: PaymentStatus;
  providerReference?: string | null;
  recordedById?: string | null;
  createdAt: string;
  booking?: {
    id: string;
    bookingNumber: string;
  };
  session?: {
    id: string;
    plateNumber: string;
  };
  recordedBy?: {
    id: string;
    name: string;
  };
}

export interface RefundRequest {
  id: string;
  paymentId: string;
  amount: string;
  reason: string;
  status: RefundStatus;
  requestedById: string;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
  payment?: {
    id: string;
    amount: string;
    method: PaymentMethod;
    bookingId?: string | null;
    sessionId?: string | null;
  };
  requestedBy?: {
    id: string;
    name: string;
    role: string;
  };
  reviewedBy?: {
    id: string;
    name: string;
  } | null;
}

export interface Settlement {
  id: string;
  companyId: string;
  periodStart: string;
  periodEnd: string;
  grossAmount: string;
  commissionAmount: string;
  netPayable: string;
  status: SettlementStatus;
  settledAt?: string | null;
  settledById?: string | null;
  createdAt: string;
  company?: {
    id: string;
    name: string;
  };
  settledBy?: {
    id: string;
    name: string;
  } | null;
}

export interface Receipt {
  id: string;
  paymentId: string;
  receiptNumber: string;
  pdfUrl?: string | null;
  // Shape written by backend payments.service.ts::generateReceipt - no top-level
  // amount/method/facility fields on the Receipt row itself, it's all in here.
  metadata: {
    amount: number;
    currency: string;
    method: PaymentMethod;
    facilityName: string;
    vehiclePlate: string;
    timestamp: string;
  };
  createdAt: string;
}

export interface CreateRefundResult {
  refundRequest: RefundRequest;
  status: RefundStatus;
  autoApproved: boolean;
}

export function listFacilityPayments(facilityId: string, query?: { method?: PaymentMethod; status?: PaymentStatus; page?: number; pageSize?: number }) {
  const params = new URLSearchParams();
  if (query?.method) params.set('method', query.method);
  if (query?.status) params.set('status', query.status);
  if (query?.page) params.set('page', String(query.page));
  if (query?.pageSize) params.set('pageSize', String(query.pageSize));
  const qs = params.toString();
  return apiFetch<{ payments: Payment[]; total: number; page: number; pageSize: number }>(
    `/facilities/${facilityId}/payments${qs ? `?${qs}` : ''}`,
  );
}

// Below env.REFUND_AUTO_APPROVE_LIMIT_ETB, the backend auto-approves and refunds
// immediately (autoApproved: true); at/above threshold it creates a PENDING request
// that a *different* admin must approve via approveRefundRequest (Rule #9).
export function createRefundRequest(paymentId: string, amount: number, reason: string) {
  return apiFetch<CreateRefundResult>('/admin/refunds', {
    method: 'POST',
    body: JSON.stringify({ paymentId, amount, reason }),
  });
}

export function listRefundRequests() {
  return apiFetch<RefundRequest[]>('/admin/refunds');
}

export function approveRefundRequest(id: string) {
  return apiFetch<RefundRequest>(`/admin/refunds/${id}/approve`, {
    method: 'POST',
  });
}

export function rejectRefundRequest(id: string, reason: string) {
  return apiFetch<RefundRequest>(`/admin/refunds/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function getReceipt(paymentId: string) {
  return apiFetch<Receipt>(`/payments/${paymentId}/receipt`);
}

export function calculateSettlements(periodStart: string, periodEnd: string) {
  return apiFetch<Settlement[]>('/admin/settlements/calculate', {
    method: 'POST',
    body: JSON.stringify({ periodStart, periodEnd }),
  });
}

export function listSettlements() {
  return apiFetch<Settlement[]>('/admin/settlements');
}

export function settlePayout(id: string) {
  return apiFetch<Settlement>(`/admin/settlements/${id}/payout`, {
    method: 'POST',
  });
}
