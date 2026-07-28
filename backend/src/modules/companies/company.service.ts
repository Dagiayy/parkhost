import { Request } from 'express';
import { CompanyStatus, Permission, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { setLogContext } from '../../lib/logContext';
import { hasPermission } from '../../middleware/permission';
import { ListCompaniesQuery, UpdateCompanyStatusInput } from './company.schemas';

const ownerSelect = { id: true, name: true, email: true } as const;

/**
 * The enforcement half of Company.status (CLAUDE.md §5 / plancompanies.md - previously
 * tracked but not gated on anywhere). Deliberately narrow: only actions that *grow* a
 * company's footprint (new parking spots, new attendants, new uploaded content) require
 * ACTIVE. Cleanup/defensive actions (deactivating an attendant, reading existing data)
 * are never blocked - a PENDING or SUSPENDED admin can still see their own account and
 * wind things down, just not expand.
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

export async function listCompaniesForAdmin(query: ListCompaniesQuery) {
  const { status, page, pageSize } = query;
  const where = status ? { status } : undefined;

  const [companies, total] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { owner: { select: ownerSelect } },
    }),
    prisma.company.count({ where }),
  ]);

  return { companies, total, page, pageSize };
}

async function getCompanyOrThrow(id: string) {
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) {
    throw new AppError('Company not found', 404);
  }
  return company;
}

/**
 * No state-machine restrictions on the transition (pending -> suspended directly is
 * fine) - matches "minimum viable now" from the request this implements. Reviewer
 * identity/reason/timestamps are the named Phase 2 extension, not built here; the audit
 * log entry is the only record of who changed a company's status and when for now.
 *
 * Permission is conditional on the *target* status, not a single fixed requirement on
 * the route - CLAUDE.md §5 lists "can approve parking operators" and "can suspend
 * accounts" as independently controllable, and this one endpoint covers both actions
 * (approve/reactivate vs. suspend). Checked here rather than as route middleware because
 * the route can't know which permission applies without inspecting the request body.
 */
export async function updateCompanyStatus(
  admin: { id: string; role: Role },
  companyId: string,
  data: UpdateCompanyStatusInput,
  req: Request,
) {
  setLogContext({ companyId });

  const requiredPermission =
    data.status === CompanyStatus.SUSPENDED ? Permission.CAN_SUSPEND_ACCOUNTS : Permission.CAN_APPROVE_OPERATORS;
  if (!(await hasPermission(admin.id, requiredPermission))) {
    throw new AppError(`Missing required permission(s): ${requiredPermission}`, 403);
  }

  const before = await getCompanyOrThrow(companyId);

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: { status: data.status },
    include: { owner: { select: ownerSelect } },
  });

  await AuditLogger.record({
    actor: admin,
    action: data.status === CompanyStatus.SUSPENDED ? 'company.suspend' : 'company.approve',
    entityType: 'Company',
    entityId: companyId,
    companyId,
    beforeState: { status: before.status },
    afterState: { status: data.status },
    req,
  });

  return updated;
}
