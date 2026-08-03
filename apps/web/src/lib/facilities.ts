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
  photos: string[];
  operatingHours: Record<string, unknown> | null;
  acceptedVehicleTypes: string[];
  securityInfo: Record<string, unknown> | null;
  rules: string | null;
  cancellationPolicy: string | null;
  supportContact: string | null;
  videoEntranceUrl: string | null;
  isCovered: boolean;
  hasSecurityGuard: boolean;
  hasCctv: boolean;
  allowsOvernight: boolean;
  isAccessible: boolean;
  gracePeriodMinutes: number;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  reservableOccupied: number;
  walkinOccupied: number;
  pricePerHour: string;
  status: FacilityStatus;
  operationalStatus: OperationalStatus;
  rejectionReason: string | null;
  reviewedById: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  provider?: FacilityProvider;
}

export interface SearchFacilitiesParams {
  lat?: number;
  lng?: number;
  radiusKm?: number;
  q?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  availableOnly?: boolean;
  openNow?: boolean;
  vehicleType?: string;
  isCovered?: boolean;
  hasSecurityGuard?: boolean;
  hasCctv?: boolean;
  allowsOvernight?: boolean;
  isAccessible?: boolean;
  sort?: 'nearest' | 'price_asc' | 'availability_desc' | 'rating';
  page?: number;
  pageSize?: number;
}

// Distinct, lighter shape from facilities.service.ts::searchFacilities's raw SQL
// projection - not the full Facility model (no reservableCapacity/reservableOccupied/
// operationalStatus/etc. here, only what's needed to render a search result card).
export interface FacilitySearchResult {
  id: string;
  name: string;
  address: string;
  city: string;
  landmarks: string | null;
  company: { id: string; name: string } | null;
  distanceKm: number | null;
  estimatedPricePerHour: number;
  operatingHours: Record<string, unknown> | null;
  availableReservableSpaces: number;
  instantBookingAvailable: boolean;
  amenities: {
    isCovered: boolean;
    hasSecurityGuard: boolean;
    hasCctv: boolean;
    allowsOvernight: boolean;
    isAccessible: boolean;
  };
}

export interface SearchFacilitiesResult {
  facilities: FacilitySearchResult[];
}

export function searchFacilities(params: SearchFacilitiesParams) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      query.append(key, String(val));
    }
  });
  const qs = query.toString();
  return apiFetch<SearchFacilitiesResult>(`/facilities/search${qs ? `?${qs}` : ''}`);
}

export interface CreateFacilityInput {
  // SUPER_ADMIN only - assigns the facility to a specific operator; ignored (and forced
  // to the caller's own company) for a COMPANY_ADMIN, see facilities.service.ts::createFacility.
  companyId?: string;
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
  landmarks?: string;
  rules?: string;
  // Accepted by updateFacilitySchema server-side (PATCH /facilities/:id) but never set at
  // creation time - only relevant to updateFacility(), not createFacility().
  cancellationPolicy?: string;
  supportContact?: string;
  videoEntranceUrl?: string;
  isCovered?: boolean;
  hasSecurityGuard?: boolean;
  hasCctv?: boolean;
  allowsOvernight?: boolean;
  isAccessible?: boolean;
  acceptedVehicleTypes?: string[];
  gracePeriodMinutes?: number;
  operatingHours?: Record<string, unknown>;
  entranceLocations?: Record<string, unknown>;
  securityInfo?: Record<string, unknown>;
  operationalStatus?: OperationalStatus;
}

export function createFacility(input: CreateFacilityInput) {
  return apiFetch<{ facility: Facility }>('/facilities', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** Only callable once the facility already exists - the storage key is scoped by facility id. */
export function uploadEntrancePhoto(facilityId: string, file: File) {
  const form = new FormData();
  form.append('photo', file);
  return apiFetch<{ key: string; url: string }>(`/facilities/${facilityId}/entrance-photo`, {
    method: 'POST',
    body: form,
  });
}

/**
 * Descriptive "what does this spot look like" photo - distinct from uploadEntrancePhoto
 * (how to get in), shown to drivers so they can visually confirm they've found the right
 * place. Same only-after-facility-exists constraint.
 */
export function uploadFacilityPhoto(facilityId: string, file: File) {
  const form = new FormData();
  form.append('photo', file);
  return apiFetch<{ key: string; url: string }>(`/facilities/${facilityId}/photo`, {
    method: 'POST',
    body: form,
  });
}

export function listMyFacilities() {
  return apiFetch<{ facilities: Facility[] }>('/facilities');
}

export function listAdminFacilities(status?: FacilityStatus) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch<{ facilities: Facility[] }>(`/facilities${qs}`);
}

export function getFacility(id: string) {
  return apiFetch<{ facility: Facility }>(`/facilities/${id}`);
}

export interface FacilityCapacity {
  facilityId: string;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  reservableOccupied: number;
  walkinOccupied: number;
  reservableAvailable: number;
  walkinAvailable: number;
}

// Backend wraps this in a { capacity } envelope (see getFacilityCapacityHandler) - the
// type here previously claimed the flat shape came back directly, which silently
// produced NaN everywhere this was rendered (capacity.data.totalCapacity was always
// undefined).
export function getFacilityCapacity(id: string) {
  return apiFetch<{ capacity: FacilityCapacity }>(`/facilities/${id}/capacity`);
}

export function updateFacility(id: string, input: Partial<CreateFacilityInput>) {
  return apiFetch<{ facility: Facility }>(`/facilities/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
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

export function updateOperationalStatus(id: string, operationalStatus: OperationalStatus) {
  return apiFetch<{ facility: Facility }>(`/facilities/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ operationalStatus }),
  });
}

// Manual re-send of the "facility closed" notification to every driver with a still-live
// CONFIRMED reservation there - covers bookings made after the automatic on-transition
// notification already fired. See facilities.service.ts::notifyAffectedCustomers.
export function notifyAffectedCustomers(facilityId: string) {
  return apiFetch<{ notifiedCount: number }>(`/facilities/${facilityId}/notify-offline`, {
    method: 'POST',
  });
}

// Generic per-entity audit trail - same AuditLog rows companies.ts's
// getCompanyActivityLog/adminUsers.ts's getAuditLogs read, just filtered to this
// facility's own entries (entityType=Facility) rather than by companyId/actorId.
export interface FacilityAuditLogEntry {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  success: boolean;
  entityType: string;
  entityId: string | null;
  beforeState: unknown;
  afterState: unknown;
  createdAt: string;
  actor?: { id: string; name: string; email: string };
}

export function getFacilityActivityLog(facilityId: string) {
  return apiFetch<{ logs: FacilityAuditLogEntry[]; total: number; page: number; pageSize: number }>(
    `/admin/audit-logs?entityType=Facility&entityId=${facilityId}&pageSize=20`,
  );
}

export function occupyWalkin(facilityId: string) {
  return apiFetch<{ success: boolean }>(`/facilities/${facilityId}/capacity/occupy-walkin`, {
    method: 'POST',
  });
}

export function releaseWalkin(facilityId: string) {
  return apiFetch<{ success: boolean }>(`/facilities/${facilityId}/capacity/release-walkin`, {
    method: 'POST',
  });
}
