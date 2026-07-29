import { apiFetch } from './api';

export type PaymentMethod = 'TELEBIRR' | 'CBE_BIRR' | 'CASH' | 'CARD';
export type PaymentStatus = 'PENDING' | 'SUCCESSFUL' | 'FAILED' | 'REFUNDED';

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
    verificationCode: string;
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
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  requestedById: string;
  firstApprovedById?: string | null;
  secondApprovedById?: string | null;
  requiresSecondApproval: boolean;
  createdAt: string;
  payment?: Payment;
  requestedBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface Settlement {
  id: string;
  companyId: string;
  periodStart: string;
  periodEnd: string;
  totalGrossRevenue: string;
  platformCommission: string;
  netPayoutAmount: string;
  status: 'CALCULATED' | 'PAID' | 'DISPUTED';
  paidAt?: string | null;
  createdAt: string;
  company?: {
    id: string;
    name: string;
  };
}

export interface Receipt {
  id: string;
  paymentId: string;
  receiptNumber: string;
  customerName: string;
  facilityName: string;
  amountPaid: string;
  paymentMethod: string;
  issuedAt: string;
  breakdown: Record<string, unknown>;
}

export function listFacilityPayments(facilityId: string) {
  return apiFetch<{ payments: Payment[] }>(`/facilities/${facilityId}/payments`);
}

export function createRefundRequest(paymentId: string, amount: number, reason: string) {
  return apiFetch<{ refund: RefundRequest }>('/admin/refunds', {
    method: 'POST',
    body: JSON.stringify({ paymentId, amount, reason }),
  });
}

export function listRefundRequests() {
  return apiFetch<{ refunds: RefundRequest[] }>('/admin/refunds');
}

export function approveRefundRequest(id: string) {
  return apiFetch<{ refund: RefundRequest }>(`/admin/refunds/${id}/approve`, {
    method: 'POST',
  });
}

export function getReceipt(paymentId: string) {
  return apiFetch<{ receipt: Receipt }>(`/payments/${paymentId}/receipt`);
}

export function calculateSettlements(periodStart: string, periodEnd: string) {
  return apiFetch<{ settlements: Settlement[] }>('/admin/settlements/calculate', {
    method: 'POST',
    body: JSON.stringify({ periodStart, periodEnd }),
  });
}

export function listSettlements() {
  return apiFetch<{ settlements: Settlement[] }>('/admin/settlements');
}

export function settlePayout(id: string) {
  return apiFetch<{ settlement: Settlement }>(`/admin/settlements/${id}/payout`, {
    method: 'POST',
  });
}
