import { apiFetch } from './api';

export type VehicleType = 'MOTORCYCLE' | 'SMALL_CAR' | 'SEDAN' | 'SUV' | 'MINIBUS' | 'DELIVERY';
// Self-declared PENDING at creation (driver app) - VERIFIED/REJECTED are only reachable
// through the admin verification queue below.
export type VehicleVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface AdminVehicleDriver {
  id: string;
  name: string;
  phone: string | null;
  email: string;
}

export interface AdminVehicle {
  id: string;
  driverId: string;
  plateNumber: string;
  vehicleType: VehicleType;
  model: string | null;
  color: string | null;
  verificationStatus: VehicleVerificationStatus;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  driver: AdminVehicleDriver;
}

export function listAdminVehicles(verificationStatus?: VehicleVerificationStatus) {
  const qs = verificationStatus ? `?verificationStatus=${verificationStatus}` : '';
  return apiFetch<{ vehicles: AdminVehicle[] }>(`/admin/vehicles${qs}`);
}

export function updateVehicleVerification(id: string, verificationStatus: VehicleVerificationStatus) {
  return apiFetch<{ vehicle: AdminVehicle }>(`/admin/vehicles/${id}/verification`, {
    method: 'PATCH',
    body: JSON.stringify({ verificationStatus }),
  });
}
