import { apiFetch } from './api';

export interface FacilityPricing {
  id: string;
  facilityId: string;
  hourlyRate: string;
  dailyMaxRate?: string | null;
  overnightRate?: string | null;
  peakHourMultiplier?: number | null;
  weekendMultiplier?: number | null;
  overstayChargePerHour?: string | null;
  cancellationFee?: string | null;
  platformCommissionPct?: number | null;
}

export interface PriceQuote {
  facilityId: string;
  arrival: string;
  departure: string;
  durationHours: number;
  basePrice: number;
  appliedMultiplier: number;
  totalPrice: number;
  cancellationFee: number;
  gracePeriodMinutes: number;
}

export interface PriceChangeRequest {
  id: string;
  facilityId: string;
  requestedById: string;
  requestedChanges: Record<string, unknown>;
  reason?: string | null;
  effectiveFrom?: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedById?: string | null;
  reviewedAt?: string | null;
  reviewNotes?: string | null;
  createdAt: string;
  facility?: {
    id: string;
    name: string;
    city: string;
  };
  requestedBy?: {
    id: string;
    name: string;
    email: string;
  };
}

export function getFacilityPricing(facilityId: string) {
  return apiFetch<{ pricing: FacilityPricing }>(`/facilities/${facilityId}/pricing`);
}

export function upsertFacilityPricing(facilityId: string, data: Partial<FacilityPricing>) {
  return apiFetch<{ pricing: FacilityPricing }>(`/facilities/${facilityId}/pricing`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function getPriceQuote(facilityId: string, arrival: string, departure: string, vehicleType?: string) {
  const query = new URLSearchParams({ arrival, departure });
  if (vehicleType) query.append('vehicleType', vehicleType);
  return apiFetch<PriceQuote>(`/facilities/${facilityId}/price-quote?${query.toString()}`);
}

export function createPriceChangeRequest(facilityId: string, requestedChanges: Record<string, unknown>, reason?: string, effectiveFrom?: string) {
  return apiFetch<{ request: PriceChangeRequest }>(`/facilities/${facilityId}/pricing/requests`, {
    method: 'POST',
    body: JSON.stringify({ requestedChanges, reason, effectiveFrom }),
  });
}

export function listFacilityPriceChangeRequests(facilityId: string) {
  return apiFetch<{ requests: PriceChangeRequest[] }>(`/facilities/${facilityId}/pricing/requests`);
}

export function listPriceChangeRequestsQueue(status: string = 'PENDING') {
  return apiFetch<{ requests: PriceChangeRequest[] }>(`/admin/pricing-requests?status=${status}`);
}

export function reviewPriceChangeRequest(id: string, status: 'APPROVED' | 'REJECTED', reviewNotes?: string) {
  return apiFetch<{ request: PriceChangeRequest }>(`/admin/pricing-requests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reviewNotes }),
  });
}
