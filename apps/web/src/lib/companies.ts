import { apiFetch } from './api';

export type CompanyStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type Language = 'EN' | 'AM';
export type CompanyEntityType = 'COMPANY' | 'INDIVIDUAL';
// Document verification, independent of CompanyStatus - see the CompanyVerificationStatus
// doc comment in schema.prisma.
export type CompanyVerificationStatus = 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED';
export type SettlementMethod = 'BANK_TRANSFER' | 'MOBILE_MONEY';
export type SettlementCycle = 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
export type CompanyDocumentType = 'TRADE_LICENSE' | 'LEGAL_REPRESENTATIVE_ID' | 'TAX_CLEARANCE' | 'OPERATING_AGREEMENT';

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

export interface CompanyDocument {
  id: string;
  companyId: string;
  type: CompanyDocumentType;
  key: string;
  url: string;
  expiresAt: string | null;
  uploadedAt: string;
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
  documents?: CompanyDocument[];
  _count?: { members: number; facilities: number };
  entityType: CompanyEntityType;
  tradeLicenseNumber: string | null;
  tinNumber: string | null;
  dateOfEstablishment: string | null;
  logoUrl: string | null;
  addressCity: string | null;
  addressSubCity: string | null;
  addressWoreda: string | null;
  addressKebele: string | null;
  addressStreet: string | null;
  verificationStatus: CompanyVerificationStatus;
  verificationRejectionReason: string | null;
  preferredSettlementMethod: SettlementMethod | null;
  settlementCycle: SettlementCycle | null;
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

export interface CompanyProfileFields {
  entityType?: CompanyEntityType;
  tradeLicenseNumber?: string;
  tinNumber?: string;
  dateOfEstablishment?: string;
  addressCity?: string;
  addressSubCity?: string;
  addressWoreda?: string;
  addressKebele?: string;
  addressStreet?: string;
  preferredSettlementMethod?: SettlementMethod;
  settlementCycle?: SettlementCycle;
}

export interface UpdateCompanyDetailsInput extends CompanyProfileFields {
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

// Admin-initiated creation - no password/ownerId field, same reasoning as attendant
// creation: the initial COMPANY_ADMIN login is always server-generated (see
// companies.service.ts::createCompanyByAdmin), returned exactly once for the admin to
// relay to the operator.
export interface CreateCompanyInput extends CompanyProfileFields {
  name: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone?: string;
  commissionRate?: number;
}

export function createCompany(input: CreateCompanyInput) {
  return apiFetch<{ company: Company; loginCode: string }>('/companies', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCompanyVerification(id: string, verificationStatus: CompanyVerificationStatus, rejectionReason?: string) {
  return apiFetch<{ company: Company }>(`/companies/${id}/verification`, {
    method: 'PATCH',
    body: JSON.stringify({ verificationStatus, rejectionReason }),
  });
}

export function listCompanyDocuments(id: string) {
  return apiFetch<{ documents: CompanyDocument[] }>(`/companies/${id}/documents`);
}

export function uploadCompanyDocument(id: string, type: CompanyDocumentType, file: File, expiresAt?: string) {
  const form = new FormData();
  form.append('document', file);
  form.append('type', type);
  if (expiresAt) form.append('expiresAt', expiresAt);
  return apiFetch<{ document: CompanyDocument }>(`/companies/${id}/documents`, {
    method: 'POST',
    body: form,
  });
}

export function uploadCompanyLogo(id: string, file: File) {
  const form = new FormData();
  form.append('logo', file);
  return apiFetch<{ key: string; url: string }>(`/companies/${id}/logo`, {
    method: 'POST',
    body: form,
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
