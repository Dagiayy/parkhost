import { apiFetch } from './api';

export type IncidentType =
  | 'RESERVED_SPACE_UNAVAILABLE'
  | 'LOCATION_CLOSED'
  | 'INCORRECT_CHARGE'
  | 'PAYMENT_COMPLETED_BOOKING_NOT_CONFIRMED'
  | 'VEHICLE_DAMAGE'
  | 'OVERSTAY_DISAGREEMENT'
  | 'STAFF_BEHAVIOR'
  | 'WRONG_LOCATION_INFO'
  | 'SECURITY_CONCERN'
  | 'GENERAL_DISPUTE';

export type IncidentStatus = 'OPEN' | 'ASSIGNED' | 'IN_REVIEW' | 'ESCALATED' | 'RESOLVED' | 'REOPENED';

export interface Incident {
  id: string;
  reporterId: string;
  reporterRole: string;
  type: IncidentType;
  facilityId: string;
  photoUrls: string[];
  notes: string;
  status: IncidentStatus;
  linkedBookingId?: string | null;
  linkedSessionId?: string | null;
  assignedToUserId?: string | null;
  resolutionNotes?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  facility?: { id: string; name: string };
  reporter?: { id: string; name: string; role: string };
  assignedToUser?: { id: string; name: string } | null;
}

export interface ListIncidentsQuery {
  status?: IncidentStatus;
  type?: IncidentType;
  facilityId?: string;
  reporterId?: string;
  linkedBookingId?: string;
  companyId?: string;
  page?: number;
  pageSize?: number;
}

export interface FileIncidentInput {
  facilityId: string;
  type: IncidentType;
  notes: string;
  photoUrls?: string[];
  linkedBookingId?: string;
  linkedSessionId?: string;
}

// Same endpoint shape for all three filing routes (driver/attendant/manager) - only the
// path and requireRole differ server-side. This is the manager's (COMPANY_ADMIN's) one.
export function fileIncident(input: FileIncidentInput) {
  return apiFetch<Incident>('/manager/incidents', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function listIncidents(query: ListIncidentsQuery = {}) {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.type) params.set('type', query.type);
  if (query.facilityId) params.set('facilityId', query.facilityId);
  if (query.reporterId) params.set('reporterId', query.reporterId);
  if (query.linkedBookingId) params.set('linkedBookingId', query.linkedBookingId);
  if (query.companyId) params.set('companyId', query.companyId);
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));
  const qs = params.toString();
  return apiFetch<{ incidents: Incident[]; total: number; page: number; pageSize: number }>(`/incidents${qs ? `?${qs}` : ''}`);
}

export function assignIncident(id: string, assignedToUserId: string) {
  return apiFetch<Incident>(`/incidents/${id}/assign`, {
    method: 'POST',
    body: JSON.stringify({ assignedToUserId }),
  });
}

export function appendIncidentNote(id: string, note: string) {
  return apiFetch<Incident>(`/incidents/${id}/note`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  });
}

export function escalateIncident(id: string) {
  return apiFetch<Incident>(`/incidents/${id}/escalate`, { method: 'POST' });
}

export function resolveIncident(id: string, resolutionNotes: string) {
  return apiFetch<Incident>(`/incidents/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ resolutionNotes }),
  });
}

export function reopenIncident(id: string) {
  return apiFetch<Incident>(`/incidents/${id}/reopen`, { method: 'POST' });
}
