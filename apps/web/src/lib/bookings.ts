import { apiFetch } from './api';

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'NO_SHOW'
  | 'DISPUTED'
  | 'REFUNDED';

export type BookingType = 'INSTANT' | 'EARLY' | 'VERY_EARLY';

export interface Booking {
  id: string;
  bookingNumber: string;
  driverId: string;
  vehicleId: string;
  facilityId: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  bookingType: BookingType;
  subtotal: string;
  serviceFee: string;
  bookingFee: string;
  deposit: string;
  total: string;
  status: BookingStatus;
  qrCode?: string | null;
  numericCode?: string | null;
  gracePeriodMinutes: number;
  holdExpiresAt?: string | null;
  confirmedAt?: string | null;
  noShowAt?: string | null;
  cancelledAt?: string | null;
  cancelledByRole?: string | null;
  cancelledById?: string | null;
  cancellationReason?: string | null;
  cancellationFee?: string | null;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  createdById?: string | null;
  createdAt: string;
  facility?: {
    id: string;
    name: string;
    city: string;
    address?: string;
  };
  driver?: {
    id: string;
    name: string;
    email?: string;
    phone?: string | null;
  };
  vehicle?: {
    id: string;
    plateNumber: string;
    vehicleType: string;
  };
  payments?: { id: string; method: string; status: string; amount: string }[];
  session?: { id: string } | null;
  _count?: { incidents: number };
}

export interface ListAdminBookingsQuery {
  status?: BookingStatus;
  search?: string;
  // Filters on startTime (the "Schedule" column), not createdAt.
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export function listAdminBookings(params: ListAdminBookingsQuery = {}) {
  const query = new URLSearchParams();
  if (params.status) query.append('status', params.status);
  if (params.search) query.append('search', params.search);
  if (params.dateFrom) query.append('dateFrom', params.dateFrom);
  if (params.dateTo) query.append('dateTo', params.dateTo);
  if (params.page) query.append('page', String(params.page));
  if (params.pageSize) query.append('pageSize', String(params.pageSize));
  const qs = query.toString();
  return apiFetch<{ bookings: Booking[]; total: number; page: number; pageSize: number }>(`/admin/bookings${qs ? `?${qs}` : ''}`);
}

export function listFacilityBookings(facilityId: string, status?: BookingStatus) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch<{ bookings: Booking[] }>(`/facilities/${facilityId}/bookings${qs}`);
}

export function getBooking(id: string) {
  return apiFetch<{ booking: Booking }>(`/driver/bookings/${id}`);
}

export function createBooking(data: any) {
  return apiFetch<{ booking: Booking }>('/driver/bookings', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function createDriverBooking(data: {
  facilityId: string;
  vehicleId: string;
  startTime: string;
  endTime: string;
  bookingType?: BookingType;
}) {
  return apiFetch<{ booking: Booking }>('/driver/bookings', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// Manager/admin "create booking on behalf of a customer" - goes through the same
// capacity-reservation + hold-timer path as a driver's own booking (CLAUDE.md Rule #1).
export function createBookingOnBehalf(data: {
  facilityId: string;
  vehicleId: string;
  driverId: string;
  startTime: string;
  endTime: string;
  bookingType?: BookingType;
}) {
  return apiFetch<{ booking: Booking }>('/admin/bookings', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function cancelBooking(id: string, cancellationReason?: string) {
  return apiFetch<{ booking: Booking }>(`/driver/bookings/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ cancellationReason }),
  });
}

export type AdminOverrideAction = 'CANCEL' | 'MODIFY_TIMES' | 'FORCE_CONFIRM' | 'RECORD_NO_SHOW';

export function adminOverrideBooking(
  id: string,
  action: AdminOverrideAction,
  reason: string,
  times?: { newStartTime: string; newEndTime: string },
) {
  return apiFetch<{ booking: Booking }>(`/admin/bookings/${id}/override`, {
    method: 'PATCH',
    body: JSON.stringify({ action, reason, ...times }),
  });
}

export function moveBooking(id: string, newFacilityId: string, reason: string) {
  return apiFetch<{ booking: Booking }>(`/bookings/${id}/move`, {
    method: 'PATCH',
    body: JSON.stringify({ newFacilityId, reason }),
  });
}
