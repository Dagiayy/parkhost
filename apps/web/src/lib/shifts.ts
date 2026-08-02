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
  variance?: number;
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
