import { apiFetch } from './api';

export interface ParkingSession {
  id: string;
  facilityId: string;
  driverId?: string | null;
  bookingId?: string | null;
  plateNumber: string;
  vehicleType: string;
  checkInTime: string;
  checkOutTime?: string | null;
  entryType: 'RESERVATION' | 'WALK_IN';
  status: 'ACTIVE' | 'COMPLETED' | 'OVERSTAYED';
  totalPrice?: string | null;
  overstayPrice?: string | null;
  facility?: {
    id: string;
    name: string;
  };
}

export function checkInByCode(code: string, facilityId: string) {
  return apiFetch<{ session: ParkingSession }>('/sessions/check-in/code', {
    method: 'POST',
    body: JSON.stringify({ code, facilityId }),
  });
}

export function checkInByPlate(plateNumber: string, facilityId: string) {
  return apiFetch<{ session: ParkingSession }>('/sessions/check-in/plate', {
    method: 'POST',
    body: JSON.stringify({ plateNumber, facilityId }),
  });
}

export function checkInByQr(qrData: string, facilityId: string) {
  return apiFetch<{ session: ParkingSession }>('/sessions/check-in/qr', {
    method: 'POST',
    body: JSON.stringify({ qrData, facilityId }),
  });
}

export function registerWalkIn(facilityId: string, plateNumber: string, vehicleType: string = 'SEDAN') {
  return apiFetch<{ session: ParkingSession }>('/sessions/walk-in', {
    method: 'POST',
    body: JSON.stringify({ facilityId, plateNumber, vehicleType }),
  });
}

export function checkOutSession(sessionId: string, paymentMethod: string = 'CASH') {
  return apiFetch<{ session: ParkingSession; overstayBilling?: any }>(`/sessions/${sessionId}/check-out`, {
    method: 'POST',
    body: JSON.stringify({ paymentMethod }),
  });
}

export function moveBookingSpace(bookingId: string, targetFacilityId: string, notes?: string) {
  return apiFetch<{ booking: any }>(`/bookings/${bookingId}/move`, {
    method: 'PATCH',
    body: JSON.stringify({ targetFacilityId, notes }),
  });
}
