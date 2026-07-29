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

export interface Booking {
  id: string;
  driverId: string;
  facilityId: string;
  vehicleType: string;
  plateNumber: string;
  scheduledArrival: string;
  scheduledDeparture: string;
  totalPrice: string;
  status: BookingStatus;
  verificationCode: string;
  qrCodeUrl?: string | null;
  holdExpiresAt?: string | null;
  confirmedAt?: string | null;
  cancelledAt?: string | null;
  cancellationReason?: string | null;
  checkedInAt?: string | null;
  checkedOutAt?: string | null;
  createdAt: string;
  facility?: {
    id: string;
    name: string;
    city: string;
    address: string;
  };
  driver?: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
  };
}

export interface ListAdminBookingsQuery {
  facilityId?: string;
  driverId?: string;
  status?: BookingStatus;
  date?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface ListAdminBookingsResponse {
  bookings: Booking[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function listAdminBookings(params: ListAdminBookingsQuery = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      query.append(key, String(val));
    }
  });
  const qs = query.toString();
  return apiFetch<ListAdminBookingsResponse>(`/admin/bookings${qs ? `?${qs}` : ''}`);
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
  scheduledArrival: string;
  scheduledDeparture: string;
  vehicleType: string;
  plateNumber: string;
}) {
  return apiFetch<{ booking: Booking }>('/driver/bookings', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function createBookingOnBehalf(data: {
  facilityId: string;
  driverId: string;
  scheduledArrival: string;
  scheduledDeparture: string;
  vehicleType: string;
  plateNumber: string;
}) {
  return apiFetch<{ booking: Booking }>('/admin/bookings/on-behalf', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function cancelBooking(id: string, reason?: string) {
  return apiFetch<{ booking: Booking }>(`/driver/bookings/${id}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export function adminOverrideBooking(id: string, action: 'CANCEL' | 'EXPIRE' | 'FORCE_COMPLETE' | 'RESET_HOLD', notes?: string) {
  return apiFetch<{ booking: Booking }>(`/admin/bookings/${id}/override`, {
    method: 'PATCH',
    body: JSON.stringify({ action, notes }),
  });
}
