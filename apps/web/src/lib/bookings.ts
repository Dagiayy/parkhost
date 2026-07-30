import { apiFetch } from './api';

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'NO_SHOW'
  | 'DISPUTED';

export type BookingType = 'INSTANT' | 'SCHEDULED';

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
}

export interface ListAdminBookingsQuery {
  status?: BookingStatus;
  search?: string;
}

export function listAdminBookings(params: ListAdminBookingsQuery = {}) {
  const query = new URLSearchParams();
  if (params.status) query.append('status', params.status);
  if (params.search) query.append('search', params.search);
  const qs = query.toString();
  // Backend caps this at 100 rows with no pagination metadata (see
  // bookings.service.ts::listAdminBookings) - not a page/pageSize API yet.
  return apiFetch<{ bookings: Booking[] }>(`/admin/bookings${qs ? `?${qs}` : ''}`);
}

export function listFacilityBookings(facilityId: string, status?: BookingStatus) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch<{ bookings: Booking[] }>(`/facilities/${facilityId}/bookings${qs}`);
}

export function getBooking(id: string) {
  return apiFetch<{ booking: Booking }>(`/driver/bookings/${id}`);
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

export type AdminOverrideAction = 'CANCEL' | 'MODIFY_TIMES' | 'FORCE_CONFIRM';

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
