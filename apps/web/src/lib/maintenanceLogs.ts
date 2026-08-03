import { apiFetch } from './api';

export type MaintenanceStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface MaintenanceLog {
  id: string;
  facilityId: string;
  title: string;
  description: string | null;
  status: MaintenanceStatus;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  reportedBy?: { id: string; name: string; role: string };
  resolvedBy?: { id: string; name: string } | null;
}

export function listMaintenanceLogs(facilityId: string) {
  return apiFetch<{ logs: MaintenanceLog[] }>(`/facilities/${facilityId}/maintenance-logs`);
}

export function createMaintenanceLog(facilityId: string, title: string, description?: string) {
  return apiFetch<{ log: MaintenanceLog }>(`/facilities/${facilityId}/maintenance-logs`, {
    method: 'POST',
    body: JSON.stringify({ title, description }),
  });
}

export function setMaintenanceLogStatus(logId: string, status: 'OPEN' | 'IN_PROGRESS') {
  return apiFetch<{ log: MaintenanceLog }>(`/maintenance-logs/${logId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function resolveMaintenanceLog(logId: string, resolutionNotes: string) {
  return apiFetch<{ log: MaintenanceLog }>(`/maintenance-logs/${logId}/resolve`, {
    method: 'POST',
    body: JSON.stringify({ resolutionNotes }),
  });
}
