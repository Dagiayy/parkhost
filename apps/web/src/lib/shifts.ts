import { apiFetch } from './api';

export type ShiftStatus = 'ACTIVE' | 'CLOSED';

export interface Shift {
  id: string;
  facilityId: string;
  attendantId: string;
  startedAt: string;
  endedAt: string | null;
  openingCashBalance: string;
  closingCashBalance: string | null;
  status: ShiftStatus;
  attendant?: { id: string; name: string; phone: string | null };
  cashCollectedDuringShift?: number;
  expectedClosingBalance?: number;
  variance?: number | null;
}

export interface FacilityShifts {
  active: Shift[];
  recent: Shift[];
}

export function listFacilityShifts(facilityId: string) {
  return apiFetch<FacilityShifts>(`/facilities/${facilityId}/shifts`);
}

export function startShift(facilityId: string, openingCashBalance = 0) {
  return apiFetch<{ shift: Shift }>('/shifts/start', {
    method: 'POST',
    body: JSON.stringify({ facilityId, openingCashBalance }),
  });
}

export function endShift(shiftId: string, closingCashBalance: number) {
  return apiFetch<{ shift: Shift }>(`/shifts/${shiftId}/end`, {
    method: 'POST',
    body: JSON.stringify({ closingCashBalance }),
  });
}

export interface AdminShift extends Shift {
  facility: { id: string; name: string; companyId: string | null; company: { id: string; name: string } | null };
  attendant: { id: string; name: string; phone: string | null };
  cashCollectedDuringShift: number;
  expectedClosingBalance: number;
  variance: number | null;
}

export interface ListAdminShiftsQuery {
  facilityId?: string;
  status?: ShiftStatus;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

// Cash Reconciliation tab (Financial Management page) - platform-wide, recomputed
// opening/closing/expected/variance per shift server-side (see
// shifts.service.ts::listAdminShifts) rather than reading a stored variance column, since
// Shift has none.
export function listAdminShifts(query: ListAdminShiftsQuery = {}) {
  const params = new URLSearchParams();
  if (query.facilityId) params.set('facilityId', query.facilityId);
  if (query.status) params.set('status', query.status);
  if (query.dateFrom) params.set('dateFrom', query.dateFrom);
  if (query.dateTo) params.set('dateTo', query.dateTo);
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));
  const qs = params.toString();
  return apiFetch<{ shifts: AdminShift[]; total: number; page: number; pageSize: number }>(`/admin/shifts${qs ? `?${qs}` : ''}`);
}
