import { apiFetch } from './api';

export interface AnalyticsOverview {
  totalRevenue: string;
  totalBookings: number;
  occupancyRate: number;
  activeFacilitiesCount: number;
  cancelRate: number;
  noShowRate: number;
  revenueByDate: Array<{ date: string; revenue: number; bookings: number }>;
  paymentSplit: { digital: number; cash: number };
}

export interface FacilityAnalytics {
  facilityId: string;
  totalRevenue: string;
  occupancyRate: number;
  peakHours: Array<{ hour: number; occupancy: number }>;
}

export interface AttendantShift {
  id: string;
  attendantId: string;
  facilityId: string;
  initialCashFloat: string;
  physicalCashCount?: string | null;
  cashVariance?: string | null;
  status: 'ACTIVE' | 'CLOSED';
  startedAt: string;
  endedAt?: string | null;
}

export function getAdminAnalyticsOverview() {
  return apiFetch<AnalyticsOverview>('/admin/analytics/overview');
}

export function getFacilityAnalytics(facilityId: string) {
  return apiFetch<FacilityAnalytics>(`/facilities/${facilityId}/analytics`);
}

export function startAttendantShift(facilityId: string, initialCashFloat: number) {
  return apiFetch<{ shift: AttendantShift }>('/attendant/shifts/start', {
    method: 'POST',
    body: JSON.stringify({ facilityId, initialCashFloat }),
  });
}

export function endAttendantShift(shiftId: string, physicalCashCount: number) {
  return apiFetch<{ shift: AttendantShift }>('/attendant/shifts/end', {
    method: 'POST',
    body: JSON.stringify({ shiftId, physicalCashCount }),
  });
}

export function getCurrentAttendantShift() {
  return apiFetch<{ shift: AttendantShift | null }>('/attendant/shifts/current');
}
