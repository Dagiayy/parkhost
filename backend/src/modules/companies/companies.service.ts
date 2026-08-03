import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { CompanyDocumentType, CompanyStatus, CompanyVerificationStatus, Permission, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { setLogContext } from '../../lib/logContext';
import { hasPermission } from '../../middleware/permission';
import { ADMIN_DASHBOARD_ROLES } from '../../lib/roles';
import { generateLoginCode } from '../../lib/credentials';
import { setDefaultPermissions } from '../../lib/permissions';
import { getStorageProvider, companyLogoKey, licenseDocKey } from '../../lib/storage';
import { CreateCompanyInput, UpdateCompanyVerificationInput } from './companies.schemas';

const PASSWORD_HASH_ROUNDS = 12;

export interface UpdateCompanyDetailsDto {
  name?: string;
  licenseDocs?: string[];
  contractDocs?: string[];
  settlementBankDetails?: Record<string, unknown>;
  settlementMobileMoney?: Record<string, unknown>;
  entityType?: 'COMPANY' | 'INDIVIDUAL';
  tradeLicenseNumber?: string;
  tinNumber?: string;
  dateOfEstablishment?: string;
  addressCity?: string;
  addressSubCity?: string;
  addressWoreda?: string;
  addressKebele?: string;
  addressStreet?: string;
  preferredSettlementMethod?: 'BANK_TRANSFER' | 'MOBILE_MONEY';
  settlementCycle?: 'DAILY' | 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
}

// phoneVerifiedAt/emailVerifiedAt/preferredLanguage added for the admin operator-detail
// page's Company Information tab (real verification status, not fabricated).
const ownerSelect = { id: true, name: true, email: true, phone: true, phoneVerifiedAt: true, emailVerifiedAt: true, preferredLanguage: true } as const;

/**
 * The enforcement half of Company.status (CLAUDE.md §5 / plancompanies.md). Deliberately
 * narrow: only actions that *grow* a company's footprint (new facilities, new attendants,
 * new uploaded content) require ACTIVE. Cleanup/defensive actions (reading existing data)
 * are never blocked.
 */
export async function assertCompanyActive(companyId: string): Promise<void> {
  setLogContext({ companyId });
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { status: true } });
  if (!company) {
    throw new AppError('Company not found', 404);
  }
  if (company.status !== CompanyStatus.ACTIVE) {
    throw new AppError(`This action requires an active company account (current status: ${company.status})`, 403);
  }
}

// Resolves stored object keys to fresh signed URLs on every read (same pattern as
// facilities.service.ts::resolvePhotoUrls) - a signed URL persisted at write time would go
// stale, so only the key is ever stored.
async function resolveKeyToUrl(key: string | null): Promise<string | null> {
  if (!key) return null;
  if (/^https?:\/\//i.test(key)) return key;
  return getStorageProvider().getSignedUrl(key);
}

async function withResolvedCompanyUrls<T extends { logoUrl: string | null; documents: { key: string }[] }>(company: T) {
  const [logoUrl, documents] = await Promise.all([
    resolveKeyToUrl(company.logoUrl),
    Promise.all(company.documents.map(async (doc) => ({ ...doc, url: await resolveKeyToUrl(doc.key) }))),
  ]);
  return { ...company, logoUrl, documents };
}

// Company creation for the public self-signup path is exclusively signupProvider's
// (CLAUDE.md §5: "only signupProvider may create one, since only it creates the matching
// Company atomically"). createCompanyByAdmin below is the second, admin-initiated path
// the same rule anticipates: same atomic transaction shape, same server-generated
// credential (see attendant creation's precedent), never a client-supplied password.

export async function listCompaniesForUser(userId: string, role: Role, statusFilter?: CompanyStatus) {
  // Every Admin Dashboard role sees every company, not just SUPER_ADMIN - an
  // ONBOARDING_OFFICER who can't see PENDING companies could never actually approve one
  // (the whole point of widening them onto this endpoint in Phase 13).
  if ((ADMIN_DASHBOARD_ROLES as readonly Role[]).includes(role)) {
    return prisma.company.findMany({
      where: statusFilter ? { status: statusFilter } : undefined,
      include: {
        owner: { select: ownerSelect },
        _count: { select: { members: true, facilities: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  return prisma.company.findMany({
    where: {
      OR: [{ ownerId: userId }, { members: { some: { id: userId } } }],
    },
    include: {
      owner: { select: ownerSelect },
      _count: { select: { members: true, facilities: true } },
    },
  });
}

async function getCompanyOrThrow(id: string) {
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      owner: { select: ownerSelect },
      // Staff tab on the operator detail page - the owner (Company Admin) plus every
      // ONFIELD_ATTENDANT with this companyId (see the User "CompanyMembers" relation).
      members: { select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true } },
      facilities: true,
      documents: { orderBy: { uploadedAt: 'desc' } },
      _count: { select: { members: true, facilities: true } },
    },
  });
  if (!company) {
    throw new AppError('Company not found', 404);
  }
  return company;
}

export async function getCompanyById(companyId: string, userId: string, role: Role) {
  const company = await getCompanyOrThrow(companyId);

  const isAdminDashboardRole = (ADMIN_DASHBOARD_ROLES as readonly Role[]).includes(role);
  if (!isAdminDashboardRole && company.ownerId !== userId && !company.members.some((m) => m.id === userId)) {
    throw new AppError('Unauthorized to view this company', 403);
  }

  return withResolvedCompanyUrls(company);
}

/**
 * Admin-initiated operator creation (onboarding spec §1-§5). Mirrors
 * auth.service.ts::signupProvider's transaction exactly - same deferred-FK trick (see the
 * comment there), same atomic User+Company creation - because CLAUDE.md §5 requires a
 * COMPANY_ADMIN to always come paired with the Company it owns, with no window where one
 * exists without the other. The only difference is who's driving (an admin, not the
 * operator themselves) and that the credential is generated for the admin to relay,
 * exactly like createAttendant().
 */
export async function createCompanyByAdmin(admin: { id: string; role: Role }, data: CreateCompanyInput, req: Request) {
  if (!(await hasPermission(admin.id, Permission.CAN_APPROVE_OPERATORS))) {
    throw new AppError(`Missing required permission(s): ${Permission.CAN_APPROVE_OPERATORS}`, 403);
  }

  const existing = await prisma.user.findUnique({ where: { email: data.ownerEmail } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const loginCode = generateLoginCode();
  const passwordHash = await bcrypt.hash(loginCode, PASSWORD_HASH_ROUNDS);
  const companyId = randomUUID();

  const company = await prisma.$transaction(async (tx) => {
    const owner = await tx.user.create({
      data: {
        email: data.ownerEmail,
        passwordHash,
        name: data.ownerName,
        phone: data.ownerPhone,
        role: Role.COMPANY_ADMIN,
        companyId,
      },
    });

    const created = await tx.company.create({
      data: {
        id: companyId,
        name: data.name,
        ownerId: owner.id,
        status: CompanyStatus.PENDING,
        commissionRate: data.commissionRate !== undefined ? data.commissionRate : undefined,
        entityType: data.entityType,
        tradeLicenseNumber: data.tradeLicenseNumber,
        tinNumber: data.tinNumber,
        dateOfEstablishment: data.dateOfEstablishment ? new Date(data.dateOfEstablishment) : undefined,
        addressCity: data.addressCity,
        addressSubCity: data.addressSubCity,
        addressWoreda: data.addressWoreda,
        addressKebele: data.addressKebele,
        addressStreet: data.addressStreet,
        preferredSettlementMethod: data.preferredSettlementMethod,
        settlementCycle: data.settlementCycle,
      },
      include: { owner: { select: ownerSelect } },
    });
    await setDefaultPermissions(tx, owner.id, Role.COMPANY_ADMIN);

    return created;
  });

  await AuditLogger.record({
    actor: admin,
    action: 'company.create',
    entityType: 'Company',
    entityId: company.id,
    companyId: company.id,
    // Same reasoning as attendant.create: the generated credential is never part of the
    // audit row - it isn't a secrets store.
    afterState: { name: company.name, ownerEmail: data.ownerEmail },
    req,
  });

  return { company, loginCode };
}

/**
 * Permission is conditional on the *target* status, not a single fixed requirement -
 * CLAUDE.md §5 lists "can approve parking operators" and "can suspend accounts" as
 * independently controllable, and this one endpoint covers both (approve/reactivate vs.
 * suspend).
 */
export async function updateCompanyStatus(
  companyId: string,
  admin: { id: string; role: Role },
  status: CompanyStatus,
  commissionRate: number | undefined,
  req: Request,
) {
  setLogContext({ companyId });

  const requiredPermission = status === CompanyStatus.SUSPENDED ? Permission.CAN_SUSPEND_ACCOUNTS : Permission.CAN_APPROVE_OPERATORS;
  if (!(await hasPermission(admin.id, requiredPermission))) {
    throw new AppError(`Missing required permission(s): ${requiredPermission}`, 403);
  }

  const before = await prisma.company.findUnique({ where: { id: companyId } });
  if (!before) {
    throw new AppError('Company not found', 404);
  }

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: {
      status,
      commissionRate: commissionRate !== undefined ? commissionRate : undefined,
    },
    include: { owner: { select: ownerSelect } },
  });

  await AuditLogger.record({
    actor: admin,
    action: status === CompanyStatus.SUSPENDED ? 'company.suspend' : 'company.approve',
    entityType: 'Company',
    entityId: companyId,
    companyId,
    beforeState: { status: before.status, commissionRate: before.commissionRate },
    afterState: { status: updated.status, commissionRate: updated.commissionRate },
    req,
  });

  return updated;
}

export async function updateCompanyDetails(
  companyId: string,
  actor: { id: string; role: Role },
  data: UpdateCompanyDetailsDto,
  req: Request,
) {
  setLogContext({ companyId });

  const before = await prisma.company.findUnique({ where: { id: companyId } });
  if (!before) {
    throw new AppError('Company not found', 404);
  }

  if (actor.role !== Role.SUPER_ADMIN && before.ownerId !== actor.id) {
    throw new AppError('Only the company owner or a super admin can edit company details', 403);
  }

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: {
      name: data.name ?? undefined,
      licenseDocs: data.licenseDocs ?? undefined,
      contractDocs: data.contractDocs ?? undefined,
      settlementBankDetails: (data.settlementBankDetails as Prisma.InputJsonValue) ?? undefined,
      settlementMobileMoney: (data.settlementMobileMoney as Prisma.InputJsonValue) ?? undefined,
      entityType: data.entityType,
      tradeLicenseNumber: data.tradeLicenseNumber,
      tinNumber: data.tinNumber,
      dateOfEstablishment: data.dateOfEstablishment ? new Date(data.dateOfEstablishment) : undefined,
      addressCity: data.addressCity,
      addressSubCity: data.addressSubCity,
      addressWoreda: data.addressWoreda,
      addressKebele: data.addressKebele,
      addressStreet: data.addressStreet,
      preferredSettlementMethod: data.preferredSettlementMethod,
      settlementCycle: data.settlementCycle,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'company.details_update',
    entityType: 'Company',
    entityId: companyId,
    companyId,
    afterState: { updatedFields: Object.keys(data) },
    req,
  });

  return updated;
}

/**
 * Document verification status (onboarding spec §3) - independent of Company.status
 * (see the CompanyVerificationStatus doc comment in schema.prisma). Gated the same way as
 * approve/suspend: this is part of the operator-approval workflow, so it shares
 * CAN_APPROVE_OPERATORS rather than inventing a new permission.
 */
export async function updateCompanyVerification(
  companyId: string,
  admin: { id: string; role: Role },
  data: UpdateCompanyVerificationInput,
  req: Request,
) {
  setLogContext({ companyId });

  if (!(await hasPermission(admin.id, Permission.CAN_APPROVE_OPERATORS))) {
    throw new AppError(`Missing required permission(s): ${Permission.CAN_APPROVE_OPERATORS}`, 403);
  }

  const before = await prisma.company.findUnique({ where: { id: companyId } });
  if (!before) {
    throw new AppError('Company not found', 404);
  }

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: {
      verificationStatus: data.verificationStatus as CompanyVerificationStatus,
      verificationRejectionReason: data.verificationStatus === 'REJECTED' ? data.rejectionReason : null,
    },
  });

  await AuditLogger.record({
    actor: admin,
    action: 'company.verification_update',
    entityType: 'Company',
    entityId: companyId,
    companyId,
    beforeState: { verificationStatus: before.verificationStatus },
    afterState: { verificationStatus: updated.verificationStatus, rejectionReason: updated.verificationRejectionReason },
    req,
  });

  return updated;
}

async function assertCanEditCompany(companyId: string, actor: { id: string; role: Role }) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    throw new AppError('Company not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN && company.ownerId !== actor.id) {
    throw new AppError('Only the company owner or a super admin can edit this company', 403);
  }
  return company;
}

/** One document per upload call, same shape as facilities.service.ts::addEntrancePhoto - a per-type re-upload replaces nothing automatically (old rows stay, e.g. for audit history of an expired license being replaced), the UI just shows the most recent per type. */
export async function addCompanyDocument(
  companyId: string,
  actor: { id: string; role: Role },
  type: CompanyDocumentType,
  file: { originalname: string; buffer: Buffer; mimetype: string },
  expiresAt: string | undefined,
  req: Request,
) {
  await assertCanEditCompany(companyId, actor);

  const key = licenseDocKey(companyId, file.originalname);
  await getStorageProvider().putObject({ key, body: file.buffer, contentType: file.mimetype });

  const document = await prisma.companyDocument.create({
    data: { companyId, type, key, expiresAt: expiresAt ? new Date(expiresAt) : undefined },
  });

  await AuditLogger.record({
    actor,
    action: 'company.document_upload',
    entityType: 'Company',
    entityId: companyId,
    companyId,
    afterState: { type, expiresAt: document.expiresAt },
    req,
  });

  return { ...document, url: await getStorageProvider().getSignedUrl(key) };
}

export async function listCompanyDocuments(companyId: string, actor: { id: string; role: Role; companyId?: string | null }) {
  const isAdminDashboardRole = (ADMIN_DASHBOARD_ROLES as readonly Role[]).includes(actor.role);
  if (!isAdminDashboardRole) {
    await assertCanEditCompany(companyId, actor);
  }

  const documents = await prisma.companyDocument.findMany({ where: { companyId }, orderBy: { uploadedAt: 'desc' } });
  return Promise.all(documents.map(async (doc) => ({ ...doc, url: await getStorageProvider().getSignedUrl(doc.key) })));
}

export async function addCompanyLogo(
  companyId: string,
  actor: { id: string; role: Role },
  file: { originalname: string; buffer: Buffer; mimetype: string },
  req: Request,
) {
  await assertCanEditCompany(companyId, actor);

  const key = companyLogoKey(companyId, file.originalname);
  await getStorageProvider().putObject({ key, body: file.buffer, contentType: file.mimetype });

  await prisma.company.update({ where: { id: companyId }, data: { logoUrl: key } });

  await AuditLogger.record({
    actor,
    action: 'company.logo_upload',
    entityType: 'Company',
    entityId: companyId,
    companyId,
    afterState: { key },
    req,
  });

  return { key, url: await getStorageProvider().getSignedUrl(key) };
}
