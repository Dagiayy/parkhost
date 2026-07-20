import { Request } from 'express';
import { prisma } from './prisma';
import { logger } from './logger';

interface AuditParams {
  userId?: string | null;
  action: string;
  success: boolean;
  req?: Request;
  metadata?: Record<string, unknown>;
}

/** Records who did what, when - required for investigating auth incidents. Never blocks the request on failure. */
export async function recordAudit({ userId, action, success, req, metadata }: AuditParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId ?? null,
        action,
        success,
        ip: req?.ip,
        userAgent: req?.get('user-agent') ?? undefined,
        metadata: metadata as never,
      },
    });
  } catch (err) {
    logger.error({ err, action }, 'Failed to write audit log');
  }
}
