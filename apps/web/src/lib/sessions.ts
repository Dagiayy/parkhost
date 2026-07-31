import { apiFetch } from './api';

export type ParkingSessionStatus = 'ACTIVE' | 'CLOSED';

export interface ParkingSession {
  id: string;
  bookingId?: string | null;
  facilityId: string;
  vehicleId?: string | null;
  plateNumber: string;
  attendantId: string;
  entryTime: string;
  exitTime?: string | null;
  entryPhoto?: string | null;
  damageNotes?: string | null;
  status: ParkingSessionStatus;
  deviceId?: string | null;
  syncedAt?: string | null;
  facility?: {
    id: string;
    name: string;
    address: string;
    city: string;
  };
  vehicle?: {
    id: string;
    plateNumber: string;
    vehicleType: string;
  } | null;
  booking?: {
    id: string;
    bookingNumber: string;
    driverId: string;
    status: string;
  } | null;
  attendant?: {
    id: string;
    name: string;
  };
}

// Only present in checkOutSession's response - computed at checkout time, never stored
// on the ParkingSession row itself.
export interface CheckedOutSession extends ParkingSession {
  durationMinutes: number;
  charge: number;
}

const sessionExtraDefaults = (entryPhoto?: string, damageNotes?: string) => ({
  entryPhoto,
  damageNotes,
});

// QR scan and numeric-code entry are the same endpoint server-side (both resolve
// against Booking.qrCode / Booking.numericCode) - "code" is whatever string was
// scanned or typed in.
export function checkInByCode(code: string, facilityId: string, entryPhoto?: string, damageNotes?: string) {
  return apiFetch<{ session: ParkingSession }>('/sessions/check-in/code', {
    method: 'POST',
    body: JSON.stringify({ code, facilityId, ...sessionExtraDefaults(entryPhoto, damageNotes) }),
  });
}

export function checkInByPlate(plateNumber: string, facilityId: string, entryPhoto?: string, damageNotes?: string) {
  return apiFetch<{ session: ParkingSession }>('/sessions/check-in/plate', {
    method: 'POST',
    body: JSON.stringify({ plateNumber, facilityId, ...sessionExtraDefaults(entryPhoto, damageNotes) }),
  });
}

// No vehicleType field exists on walk-in registration (walkInRegistrationSchema) - a
// walk-in has no Vehicle row, only a plate.
export function registerWalkIn(facilityId: string, plateNumber: string, entryPhoto?: string, damageNotes?: string) {
  return apiFetch<{ session: ParkingSession }>('/sessions/walk-in', {
    method: 'POST',
    body: JSON.stringify({ facilityId, plateNumber, ...sessionExtraDefaults(entryPhoto, damageNotes) }),
  });
}

// paymentMethod is required by the service layer only when there's an actual amount
// owed (a booking-linked session with no overstay has nothing to charge) - omit it and
// let the backend tell you if it was actually required.
export function checkOutSession(sessionId: string, paymentMethod?: string, damageNotes?: string) {
  return apiFetch<{ session: CheckedOutSession }>(`/sessions/${sessionId}/check-out`, {
    method: 'POST',
    body: JSON.stringify({ paymentMethod, damageNotes }),
  });
}

export function listFacilitySessions(facilityId: string) {
  return apiFetch<{ sessions: ParkingSession[] }>(`/facilities/${facilityId}/sessions`);
}
