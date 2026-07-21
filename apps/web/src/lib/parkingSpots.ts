import { apiFetch } from './api';

export type SpotStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ParkingSpotProvider {
  id: string;
  name: string;
  email: string;
}

export interface ParkingSpot {
  id: string;
  providerId: string;
  title: string;
  description: string | null;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  pricePerHour: string; // Prisma Decimal is serialized as a string
  totalSlots: number;
  photos: string[];
  status: SpotStatus;
  rejectionReason: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  provider?: ParkingSpotProvider;
}

export interface CreateParkingSpotInput {
  title: string;
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  pricePerHour: number;
  totalSlots: number;
  photos?: string[];
}

export function createParkingSpot(input: CreateParkingSpotInput) {
  return apiFetch<{ spot: ParkingSpot }>('/provider/parking-spots', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listMyParkingSpots() {
  return apiFetch<{ spots: ParkingSpot[] }>('/provider/parking-spots');
}

export function listAdminParkingSpots(status?: SpotStatus) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch<{ spots: ParkingSpot[] }>(`/admin/parking-spots${qs}`);
}

export function approveParkingSpot(id: string) {
  return apiFetch<{ spot: ParkingSpot }>(`/admin/parking-spots/${id}/approve`, { method: 'PATCH' });
}

export function rejectParkingSpot(id: string, reason: string) {
  return apiFetch<{ spot: ParkingSpot }>(`/admin/parking-spots/${id}/reject`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}
