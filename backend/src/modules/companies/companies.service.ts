import { Request } from 'express';
import { CompanyStatus, Permission, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { setLogContext } from '../../lib/logContext';
import { hasPermission } from '../../middleware/permission';
import { ADMIN_DASHBOARD_ROLES } from '../../lib/roles';

export interface UpdateCompanyDetailsDto {
  name?: string;
  licenseDocs?: string[];
  contractDocs?: string[];
  settlementBankDetails?: Record<string, unknown>;
  settlementMobileMoney?: Record<string, unknown>;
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

// Company creation is deliberately NOT exposed as a standalone endpoint here - CLAUDE.md
// §5: "COMPANY_ADMIN specifically can never be assigned via PATCH /admin/users/:id/role -
// only signupProvider may create one, since only it creates the matching Company
// atomically." A second creation path would either be dead code (a COMPANY_ADMIN already
// owns a company - Company.ownerId is @unique) or violate the User_role_companyId_check
// constraint (a SUPER_ADMIN must never have a companyId).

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

  return company;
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
