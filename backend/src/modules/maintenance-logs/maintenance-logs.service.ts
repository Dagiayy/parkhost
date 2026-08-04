import { Request } from 'express';
import { Role, MaintenanceStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { assertCompanyScope } from '../facilities/facilities.service';
import { CreateMaintenanceLogInput, ResolveMaintenanceLogInput, SetMaintenanceStatusInput } from './maintenance-logs.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

const logInclude = {
  reportedBy: { select: { id: true, name: true, role: true } },
  resolvedBy: { select: { id: true, name: true } },
} as const;

export async function createMaintenanceLog(facilityId: string, actor: Actor, input: CreateMaintenanceLogInput, req?: Request) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, select: { id: true, companyId: true, providerId: true } });
  if (!facility) throw new AppError('Facility not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const log = await prisma.maintenanceLog.create({
    data: { facilityId, reportedById: actor.id, title: input.title, description: input.description },
    include: logInclude,
  });

  await AuditLogger.record({
    actor,
    action: 'maintenance_log.create',
    entityType: 'MaintenanceLog',
    entityId: log.id,
    companyId: facility.companyId,
    afterState: { title: input.title },
    req,
  });

  return log;
}

export async function listMaintenanceLogs(facilityId: string, actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, select: { id: true, companyId: true, providerId: true } });
  if (!facility) throw new AppError('Facility not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  return prisma.maintenanceLog.findMany({ where: { facilityId }, include: logInclude, orderBy: { createdAt: 'desc' } });
}

async function getLogOrThrow(logId: string, actor: Actor) {
  const log = await prisma.maintenanceLog.findUnique({
    where: { id: logId },
    include: { facility: { select: { id: true, companyId: true, providerId: true } } },
  });
  if (!log) throw new AppError('Maintenance log not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(log.facility, actor);
  }
  return log;
}

export async function setMaintenanceLogStatus(logId: string, actor: Actor, input: SetMaintenanceStatusInput, req?: Request) {
  const log = await getLogOrThrow(logId, actor);
  if (log.status === MaintenanceStatus.RESOLVED) {
    throw new AppError('This maintenance log is already resolved', 409);
  }

  const updated = await prisma.maintenanceLog.update({ where: { id: logId }, data: { status: input.status }, include: logInclude });

  await AuditLogger.record({ actor, action: 'maintenance_log.status_change', entityType: 'MaintenanceLog', entityId: logId, afterState: input, req });

  return updated;
}

export async function resolveMaintenanceLog(logId: string, actor: Actor, input: ResolveMaintenanceLogInput, req?: Request) {
  const log = await getLogOrThrow(logId, actor);
  if (log.status === MaintenanceStatus.RESOLVED) {
    throw new AppError('This maintenance log is already resolved', 409);
  }

  const updated = await prisma.maintenanceLog.update({
    where: { id: logId },
    data: {
      status: MaintenanceStatus.RESOLVED,
      resolutionNotes: input.resolutionNotes,
      resolvedAt: new Date(),
      resolvedById: actor.id,
    },
    include: logInclude,
  });

  await AuditLogger.record({
    actor,
    action: 'maintenance_log.resolve',
    entityType: 'MaintenanceLog',
    entityId: logId,
    afterState: { resolutionNotes: input.resolutionNotes },
    req,
  });

  return updated;
}
