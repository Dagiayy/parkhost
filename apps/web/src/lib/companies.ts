import { apiFetch } from './api';

export type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type Language = 'EN' | 'AM';

export interface CompanyOwner {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  phoneVerifiedAt?: string | null;
  emailVerifiedAt?: string | null;
  preferredLanguage?: Language;
}

export interface CompanyMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export interface Company {
  id: string;
  name: string;
  ownerId: string;
  status: CompanyStatus;
  licenseDocs: string[];
  contractDocs: string[];
  commissionRate: string;
  settlementBankDetails: Record<string, unknown> | null;
  settlementMobileMoney: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  owner?: CompanyOwner;
  // Only present on getCompany(id), not listCompanies - see companies.service.ts::getCompanyOrThrow.
  members?: CompanyMember[];
  _count?: { members: number; facilities: number };
}

export function listCompanies(status?: CompanyStatus) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch<{ companies: Company[] }>(`/companies${qs}`);
}

export function getCompany(id: string) {
  return apiFetch<{ company: Company }>(`/companies/${id}`);
}

// Backend gates on target status: SUSPENDED needs CAN_SUSPEND_ACCOUNTS, anything else
// needs CAN_APPROVE_OPERATORS (CLAUDE.md §5 - these are independently toggleable).
export function updateCompanyStatus(id: string, status: CompanyStatus, commissionRate?: number) {
  return apiFetch<{ company: Company }>(`/companies/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, commissionRate }),
  });
}

export interface UpdateCompanyDetailsInput {
  name?: string;
  licenseDocs?: string[];
  contractDocs?: string[];
  settlementBankDetails?: Record<string, unknown>;
  settlementMobileMoney?: Record<string, unknown>;
}

export function updateCompanyDetails(id: string, input: UpdateCompanyDetailsInput) {
  return apiFetch<{ company: Company }>(`/companies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export interface CompanyAuditLogEntry {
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

// SUPER_ADMIN/OPS_ADMIN only (see audit.routes.ts) - a 403 here just means this admin
// role can't see the platform audit log, not that the operator has no history.
export function getCompanyActivityLog(id: string) {
  return apiFetch<{ logs: CompanyAuditLogEntry[]; total: number; page: number; pageSize: number }>(
    `/admin/audit-logs?companyId=${id}&pageSize=50`,
  );
}
