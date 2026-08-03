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
export type IncidentPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Incident {
  id: string;
  reporterId: string;
  reporterRole: string;
  type: IncidentType;
  priority: IncidentPriority;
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
  reporter?: { id: string; name: string; role: string; phone?: string | null; email?: string | null };
  assignedToUser?: { id: string; name: string } | null;
  // Only present on listIncidents' rows, not the wider getIncident() detail shape below
  // (which nests the full booking under linkedBooking instead).
  linkedBooking?: { id: string; bookingNumber: string } | null;
}

// The full single-ticket view (GET /incidents/:id) - same base fields as Incident, but
// with the linked booking/session/payments actually joined in, and reporter/assignee
// contact info always present (rather than the list endpoint's lighter include).
export interface IncidentDetail extends Omit<Incident, 'linkedBooking'> {
  facility: { id: string; name: string; companyId: string | null; city: string; address: string };
  reporter: { id: string; name: string; role: string; phone: string | null; email: string | null };
  assignedToUser?: { id: string; name: string; phone: string | null; email: string | null } | null;
  linkedBooking?: {
    id: string;
    bookingNumber: string;
    status: string;
    startTime: string;
    endTime: string;
    total: string;
    driver: { id: string; name: string; phone: string | null; email: string | null };
    vehicle: { id: string; plateNumber: string; vehicleType: string };
    payments: IncidentPayment[];
  } | null;
  linkedSession?: {
    id: string;
    plateNumber: string;
    entryTime: string;
    exitTime: string | null;
    payments: IncidentPayment[];
  } | null;
}

export interface IncidentPayment {
  id: string;
  method: string;
  status: string;
  amount: string;
  providerReference: string | null;
  createdAt: string;
}

export interface ListIncidentsQuery {
  status?: IncidentStatus;
  type?: IncidentType;
  priority?: IncidentPriority;
  // "Reporter Type" filter (Driver / Attendant / Operator=COMPANY_ADMIN)
  reporterRole?: string;
  facilityId?: string;
  reporterId?: string;
  linkedBookingId?: string;
  companyId?: string;
  dateFrom?: string;
  dateTo?: string;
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
  if (query.priority) params.set('priority', query.priority);
  if (query.reporterRole) params.set('reporterRole', query.reporterRole);
  if (query.facilityId) params.set('facilityId', query.facilityId);
  if (query.reporterId) params.set('reporterId', query.reporterId);
  if (query.linkedBookingId) params.set('linkedBookingId', query.linkedBookingId);
  if (query.companyId) params.set('companyId', query.companyId);
  if (query.dateFrom) params.set('dateFrom', query.dateFrom);
  if (query.dateTo) params.set('dateTo', query.dateTo);
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));
  const qs = params.toString();
  return apiFetch<{ incidents: Incident[]; total: number; page: number; pageSize: number }>(`/incidents${qs ? `?${qs}` : ''}`);
}

export function getIncident(id: string) {
  return apiFetch<IncidentDetail>(`/incidents/${id}`);
}

export function setIncidentPriority(id: string, priority: IncidentPriority) {
  return apiFetch<Incident>(`/incidents/${id}/priority`, {
    method: 'PATCH',
    body: JSON.stringify({ priority }),
  });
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

// Real activity timeline for the detail page's "Communication & Internal Notes" section -
// every assign/note/escalate/resolve/reopen/priority-change is already audited with a
// real actor+timestamp (see incidents.service.ts), so this is that, not a separate log.
export interface IncidentActivityLogEntry {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  success: boolean;
  beforeState: Record<string, unknown> | null;
  afterState: Record<string, unknown> | null;
  createdAt: string;
  actor?: { id: string; name: string; email: string };
}

export function getIncidentActivityLog(incidentId: string) {
  return apiFetch<{ logs: IncidentActivityLogEntry[]; total: number }>(
    `/admin/audit-logs?entityType=Incident&entityId=${incidentId}&pageSize=50`,
  );
}
