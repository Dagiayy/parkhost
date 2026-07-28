import { apiFetch } from './api';

export type FacilityStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type OperationalStatus = 'ACTIVE' | 'FULL' | 'CLOSED' | 'MAINTENANCE';

export interface FacilityProvider {
  id: string;
  name: string;
  email: string;
}

export interface Facility {
  id: string;
  providerId: string;
  companyId: string | null;
  name: string;
  description: string | null;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  landmarks: string | null;
  entranceLocations: Record<string, unknown> | null;
  entrancePhotos: string[];
  operatingHours: Record<string, unknown> | null;
  acceptedVehicleTypes: string[];
  securityInfo: Record<string, unknown> | null;
  rules: string | null;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  reservableOccupied: number;
  walkinOccupied: number;
  pricePerHour: string; // Prisma Decimal is serialized as a string
  status: FacilityStatus;
  operationalStatus: OperationalStatus;
  rejectionReason: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  provider?: FacilityProvider;
}

export interface CreateFacilityInput {
  name: string;
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  pricePerHour: number;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
}

export function createFacility(input: CreateFacilityInput) {
  return apiFetch<{ facility: Facility }>('/facilities', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listMyFacilities() {
  return apiFetch<{ facilities: Facility[] }>('/facilities');
}

export function listAdminFacilities(status?: FacilityStatus) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch<{ facilities: Facility[] }>(`/facilities${qs}`);
}

export function approveFacility(id: string) {
  return apiFetch<{ facility: Facility }>(`/facilities/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'APPROVED' }),
  });
}

export function rejectFacility(id: string, rejectionReason: string) {
  return apiFetch<{ facility: Facility }>(`/facilities/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'REJECTED', rejectionReason }),
  });
}
