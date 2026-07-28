import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { ListAuditLogsQuery } from './audit.schemas';

const actorSelect = { id: true, name: true, email: true } as const;

// Read-only view onto rows AuditLogger.record() wrote - this module never writes an
// audit row itself, matching CLAUDE.md's "the single write path is AuditLogger.record(),
// no endpoint writes an audit row any other way."
export async function listAuditLogs(query: ListAuditLogsQuery) {
  const { action, entityType, entityId, actorId, actorRole, companyId, success, page, pageSize } = query;

  const where: Prisma.AuditLogWhereInput = {
    ...(action && { action }),
    ...(entityType && { entityType }),
    ...(entityId && { entityId }),
    ...(actorId && { actorId }),
    ...(actorRole && { actorRole }),
    ...(companyId && { companyId }),
    ...(success !== undefined && { success }),
  };

  const [logs, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { actor: { select: actorSelect } },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs, total, page, pageSize };
}
