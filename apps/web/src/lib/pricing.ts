import { apiFetch } from './api';

export interface FacilityPricing {
  id: string;
  facilityId: string;
  hourlyRate: string;
  dailyRate?: string | null;
  overnightRate?: string | null;
  minBookingMinutes: number;
  maxBookingMinutes: number;
  cancellationFee: string;
  overstayChargePerHour: string;
  platformCommissionRate: string;
  createdAt: string;
  updatedAt: string;
}

// hourlyRate and overstayChargePerHour are required on every write (direct or
// requested) - see upsertFacilityPricingSchema. Every other field is a true partial
// patch: omitted means "keep whatever's already configured."
export interface PricingInput {
  hourlyRate: number;
  overstayChargePerHour: number;
  dailyRate?: number | null;
  overnightRate?: number | null;
  minBookingMinutes?: number;
  maxBookingMinutes?: number;
  cancellationFee?: number;
  platformCommissionRate?: number;
}

export interface PriceQuote {
  durationMinutes: number;
  strategy: 'hourly' | 'daily' | 'overnight';
  subtotal: number;
  platformCommission: number;
  providerPayout: number;
  candidates: {
    hourly: number;
    daily: number | null;
    overnight: number | null;
  };
}

export type PriceChangeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface PriceChangeRequest {
  id: string;
  facilityId: string;
  requestedById: string;
  requestedChanges: PricingInput;
  note?: string | null;
  status: PriceChangeRequestStatus;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt: string;
  facility?: {
    id: string;
    name: string;
    companyId: string | null;
  };
  requestedBy?: {
    id: string;
    name: string;
    email: string;
  };
  reviewedBy?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

// COMPANY_ADMIN/SUPER_ADMIN only (company-scoped) - read the facility's current rates.
export function getFacilityPricing(facilityId: string) {
  return apiFetch<{ pricing: FacilityPricing }>(`/facilities/${facilityId}/pricing`);
}

// Direct write - SUPER_ADMIN/FINANCE_ADMIN + CAN_CHANGE_PRICES only (CLAUDE.md Rule #4).
// A COMPANY_ADMIN always gets 403 here; use createPriceChangeRequest instead.
export function upsertFacilityPricing(facilityId: string, data: PricingInput) {
  return apiFetch<{ pricing: FacilityPricing }>(`/facilities/${facilityId}/pricing`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// Public - no auth required.
export function getPriceQuote(facilityId: string, arrivalAt: string, departureAt: string) {
  const query = new URLSearchParams({ arrivalAt, departureAt });
  return apiFetch<{ quote: PriceQuote }>(`/facilities/${facilityId}/price-quote?${query.toString()}`);
}

// The manager's only pricing lever (Rule #4) - queues a PENDING request, never writes
// FacilityPricing directly. Needs CAN_EDIT_FACILITY (COMPANY_ADMIN has this by default).
export function createPriceChangeRequest(facilityId: string, changes: PricingInput, note?: string) {
  return apiFetch<{ request: PriceChangeRequest }>(`/facilities/${facilityId}/pricing/requests`, {
    method: 'POST',
    body: JSON.stringify({ changes, note }),
  });
}

export function listFacilityPriceChangeRequests(facilityId: string) {
  return apiFetch<{ requests: PriceChangeRequest[] }>(`/facilities/${facilityId}/pricing/requests`);
}

// SUPER_ADMIN/FINANCE_ADMIN cross-facility queue - not reachable by COMPANY_ADMIN.
// status omitted (or 'ALL') returns every status - used for the Price Change History tab,
// and for computing "approved/rejected today" summary cards without three separate calls.
export function listPriceChangeRequestsQueue(status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL' = 'PENDING', pageSize = 100) {
  const qs = new URLSearchParams();
  if (status !== 'ALL') qs.set('status', status);
  qs.set('pageSize', String(pageSize));
  return apiFetch<{ requests: PriceChangeRequest[]; total: number; page: number; pageSize: number }>(
    `/admin/pricing-requests?${qs.toString()}`,
  );
}

// Direct pricing edits (not via the request/approval flow) - real before/after values per
// field, unlike PriceChangeRequest.requestedChanges which only ever has the new values.
// See pricing.service.ts::upsertFacilityPricing's 'price.change' audit entry.
export interface PricingAuditLogEntry {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  success: boolean;
  entityType: string;
  entityId: string | null;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  createdAt: string;
  actor?: { id: string; name: string; email: string };
}

export function getPricingChangeLog(pageSize = 100) {
  return apiFetch<{ logs: PricingAuditLogEntry[]; total: number; page: number; pageSize: number }>(
    `/admin/audit-logs?action=price.change&entityType=Facility&pageSize=${pageSize}`,
  );
}

// SUPER_ADMIN/FINANCE_ADMIN + CAN_CHANGE_PRICES only. rejectionReason is required when
// rejecting (server-enforced).
export function reviewPriceChangeRequest(id: string, status: 'APPROVED' | 'REJECTED', rejectionReason?: string) {
  return apiFetch<{ request: PriceChangeRequest }>(`/admin/pricing-requests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, rejectionReason }),
  });
}
