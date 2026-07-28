export type Role = 'SUPER_ADMIN' | 'PROVIDER' | 'ATTENDANT' | 'DRIVER';

export type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type FacilityStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
export type OperationalStatus = 'ACTIVE' | 'FULL' | 'CLOSED' | 'MAINTENANCE';

export type VehicleCategory =
  | 'MOTORCYCLE'
  | 'SMALL_CAR'
  | 'SEDAN'
  | 'SUV'
  | 'MINIBUS'
  | 'DELIVERY';

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  companyId?: string | null;
}

export interface Company {
  id: string;
  name: string;
  ownerId: string;
  status: CompanyStatus;
  licenseDocs: string[];
  contractDocs: string[];
  commissionRate: number;
  settlementBankDetails?: Record<string, unknown> | null;
  settlementMobileMoney?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface CapacityCounters {
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  reservableOccupied: number;
  walkinOccupied: number;
  reservableAvailable: number;
  walkinAvailable: number;
}

export interface Facility {
  id: string;
  companyId?: string | null;
  providerId: string;
  name: string;
  description?: string | null;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  landmarks?: string | null;
  entranceLocations?: Record<string, unknown> | null;
  entrancePhotos: string[];
  operatingHours?: Record<string, unknown> | null;
  acceptedVehicleTypes: VehicleCategory[];
  securityInfo?: Record<string, unknown> | null;
  rules?: string | null;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  reservableOccupied: number;
  walkinOccupied: number;
  pricePerHour: number;
  status: FacilityStatus;
  operationalStatus: OperationalStatus;
  rejectionReason?: string | null;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ParkingSpot {
  id: string;
  ownerId: string;
  address: string;
  pricePerHour: number;
  status: 'AVAILABLE' | 'UNAVAILABLE';
}

export interface Booking {
  id: string;
  driverId: string;
  spotId: string;
  startTime: string;
  endTime: string;
  status: 'PENDING' | 'CONFIRMED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

