import { apiFetch } from './api';
import { OperatorEarningsRow } from './reports';

export interface FacilityAttendant {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  companyId: string | null;
  isActive: boolean;
  createdAt: string;
}

export function getFacilityAttendants(facilityId: string) {
  return apiFetch<{ attendants: FacilityAttendant[] }>(`/admin/facilities/${facilityId}/attendants`);
}

export interface FacilitySettlement {
  scope: 'company';
  settlements: Array<{
    id: string;
    periodStart: string;
    periodEnd: string;
    grossAmount: string;
    commissionAmount: string;
    netPayable: string;
    status: 'PENDING' | 'SETTLED';
    settledAt: string | null;
  }>;
  currentPeriodEarnings: OperatorEarningsRow[] | null;
}

export function getFacilitySettlement(facilityId: string) {
  return apiFetch<FacilitySettlement>(`/admin/facilities/${facilityId}/settlement`);
}

export interface UpcomingArrival {
  id: string;
  bookingNumber: string;
  startTime: string;
  endTime: string;
  driver: { id: string; name: string; phone: string | null };
  vehicle: { plateNumber: string; vehicleType: string };
}

export function getFacilityUpcomingArrivals(facilityId: string) {
  return apiFetch<{ arrivals: UpcomingArrival[] }>(`/admin/facilities/${facilityId}/upcoming-arrivals`);
}

export interface FacilityBusyPeriods {
  basis: string;
  byHour: Array<{ hour: number; avgBookingsPerDay: number }>;
}

export function getFacilityBusyPeriods(facilityId: string) {
  return apiFetch<FacilityBusyPeriods>(`/admin/facilities/${facilityId}/busy-periods`);
}
