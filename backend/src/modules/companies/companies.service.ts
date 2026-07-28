import { Request } from 'express';
import { CompanyStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { recordAuditLog } from '../../lib/audit';

export interface CreateCompanyDto {
  name: string;
  licenseDocs?: string[];
  contractDocs?: string[];
  settlementBankDetails?: Record<string, unknown>;
  settlementMobileMoney?: Record<string, unknown>;
}

export async function createCompany(ownerId: string, data: CreateCompanyDto, req?: Request) {
  // Check if owner already owns a company
  const existing = await prisma.company.findUnique({ where: { ownerId } });
  if (existing) {
    throw new Error('User already owns a registered company/operator account');
  }

  const company = await prisma.$transaction(async (tx) => {
    const created = await tx.company.create({
      data: {
        name: data.name,
        ownerId,
        licenseDocs: data.licenseDocs ?? [],
        contractDocs: data.contractDocs ?? [],
        settlementBankDetails: data.settlementBankDetails ? JSON.stringify(data.settlementBankDetails) : undefined,
        settlementMobileMoney: data.settlementMobileMoney ? JSON.stringify(data.settlementMobileMoney) : undefined,
        status: CompanyStatus.PENDING,
      },
    });

    // Link user to company
    await tx.user.update({
      where: { id: ownerId },
      data: { companyId: created.id },
    });

    return created;
  });

  await recordAuditLog({
    userId: ownerId,
    action: 'COMPANY_CREATED',
    success: true,
    ip: req?.ip,
    userAgent: req?.headers['user-agent'],
    metadata: { companyId: company.id, name: company.name },
  });

  return company;
}

export async function listCompaniesForUser(userId: string, role: Role, statusFilter?: CompanyStatus) {
  if (role === Role.SUPER_ADMIN) {
    return prisma.company.findMany({
      where: statusFilter ? { status: statusFilter } : undefined,
      include: {
        owner: { select: { id: true, name: true, email: true, phone: true } },
        _count: { select: { members: true, facilities: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Provider or Manager
  return prisma.company.findMany({
    where: {
      OR: [
        { ownerId: userId },
        { members: { some: { id: userId } } },
      ],
    },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      _count: { select: { members: true, facilities: true } },
    },
  });
}

export async function getCompanyById(companyId: string, userId: string, role: Role) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: {
      owner: { select: { id: true, name: true, email: true, phone: true } },
      members: { select: { id: true, name: true, email: true, role: true } },
      facilities: true,
      _count: { select: { members: true, facilities: true } },
    },
  });

  if (!company) {
    throw new Error('Company not found');
  }

  // Permission check: Super Admin or Member/Owner of the company
  if (role !== Role.SUPER_ADMIN && company.ownerId !== userId && !company.members.some((m) => m.id === userId)) {
    throw new Error('Unauthorized to view this company');
  }

  return company;
}

export async function updateCompanyStatus(
  companyId: string,
  adminId: string,
  status: CompanyStatus,
  commissionRate?: number,
  req?: Request,
) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    throw new Error('Company not found');
  }

  const beforeState = { status: company.status, commissionRate: company.commissionRate };

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: {
      status,
      commissionRate: commissionRate !== undefined ? commissionRate : undefined,
    },
  });

  await recordAuditLog({
    userId: adminId,
    action: 'COMPANY_STATUS_UPDATED',
    success: true,
    ip: req?.ip,
    userAgent: req?.headers['user-agent'],
    metadata: {
      companyId,
      before: beforeState,
      after: { status: updated.status, commissionRate: updated.commissionRate },
    },
  });

  return updated;
}

export async function updateCompanyDetails(
  companyId: string,
  userId: string,
  role: Role,
  data: Partial<CreateCompanyDto>,
  req?: Request,
) {
  const company = await prisma.company.findUnique({ where: { id: companyId } });
  if (!company) {
    throw new Error('Company not found');
  }

  if (role !== Role.SUPER_ADMIN && company.ownerId !== userId) {
    throw new Error('Only company owner or super admin can edit company details');
  }

  const updated = await prisma.company.update({
    where: { id: companyId },
    data: {
      name: data.name ?? undefined,
      licenseDocs: data.licenseDocs ?? undefined,
      contractDocs: data.contractDocs ?? undefined,
      settlementBankDetails: data.settlementBankDetails ? JSON.stringify(data.settlementBankDetails) : undefined,
      settlementMobileMoney: data.settlementMobileMoney ? JSON.stringify(data.settlementMobileMoney) : undefined,
    },
  });

  await recordAuditLog({
    userId,
    action: 'COMPANY_DETAILS_UPDATED',
    success: true,
    ip: req?.ip,
    userAgent: req?.headers['user-agent'],
    metadata: { companyId },
  });

  return updated;
}
