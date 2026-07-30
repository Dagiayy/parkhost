import { apiFetch } from './api';

export type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';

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
  owner?: { id: string; name: string; email: string; phone?: string | null };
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
