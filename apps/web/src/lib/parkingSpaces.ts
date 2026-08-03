import { apiFetch } from './api';

export type ParkingSpaceCategory = 'STANDARD' | 'ACCESSIBLE' | 'MOTORCYCLE' | 'TRUCK_BUS' | 'EV_CHARGING';
export type ParkingSpaceStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'UNAVAILABLE';

export interface ParkingSpace {
  id: string;
  facilityId: string;
  spaceNumber: string;
  floor: string | null;
  zone: string | null;
  isCovered: boolean;
  category: ParkingSpaceCategory;
  maxHeightCm: number | null;
  maxLengthCm: number | null;
  status: ParkingSpaceStatus;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ParkingSpaceDetail {
  space: ParkingSpace;
  currentOccupant: {
    plateNumber: string;
    vehicleType: string | null;
    checkedInAt: string;
    expectedDeparture: string | null;
    attendant: { id: string; name: string } | null;
    bookingNumber: string | null;
  } | null;
  upcomingReservation: null;
  sensorIntegration: { status: 'NOT_CONNECTED'; note: string };
  analytics: {
    totalSessions: number;
    totalOccupiedMinutes: number;
    avgDurationMinutes: number;
    revenueTotal: number;
  };
}

export interface CreateParkingSpaceInput {
  spaceNumber: string;
  floor?: string;
  zone?: string;
  isCovered?: boolean;
  category?: ParkingSpaceCategory;
  maxHeightCm?: number;
  maxLengthCm?: number;
}

export function listParkingSpaces(facilityId: string) {
  return apiFetch<{ spaces: ParkingSpace[] }>(`/facilities/${facilityId}/spaces`);
}

export function createParkingSpace(facilityId: string, input: CreateParkingSpaceInput) {
  return apiFetch<{ space: ParkingSpace }>(`/facilities/${facilityId}/spaces`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function getParkingSpaceDetail(spaceId: string) {
  return apiFetch<ParkingSpaceDetail>(`/spaces/${spaceId}`);
}

export function updateParkingSpace(spaceId: string, input: Partial<CreateParkingSpaceInput & { status: ParkingSpaceStatus; isActive: boolean }>) {
  return apiFetch<{ space: ParkingSpace }>(`/spaces/${spaceId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deactivateParkingSpace(spaceId: string) {
  return apiFetch<{ space: ParkingSpace }>(`/spaces/${spaceId}`, { method: 'DELETE' });
}
