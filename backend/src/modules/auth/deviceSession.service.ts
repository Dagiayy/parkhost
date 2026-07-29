import { randomUUID } from 'crypto';
import { Request } from 'express';
import { DeviceType, Prisma, PrismaClient, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { NotificationService } from '../notifications/notifications.service';

type Client = PrismaClient | Prisma.TransactionClient;

const DEVICE_ID_HEADER = 'x-device-id';
const DEVICE_TYPE_HEADER = 'x-device-type';

export interface DeviceInfo {
  deviceId: string;
  deviceType: DeviceType;
}

/**
 * All three clients (web, mobile driver, mobile attendant) now generate and persist a
 * device id and send it as X-Device-Id (see planDeviceSessions.md) - the randomUUID()
 * fallback here only fires for a caller that doesn't send the header at all (a raw API
 * call, a future client that hasn't adopted it yet), in which case that request is
 * treated as its own one-off device rather than failing.
 */
export function getDeviceInfo(req: Request): DeviceInfo {
  const deviceId = req.get(DEVICE_ID_HEADER) ?? randomUUID();
  const rawType = req.get(DEVICE_TYPE_HEADER)?.toUpperCase();
  const deviceType = rawType === 'IOS' || rawType === 'ANDROID' ? (rawType as DeviceType) : DeviceType.WEB;
  return { deviceId, deviceType };
}

/** Called on every credentialed login (password or signup) - the only place lastLoginAt moves. */
export async function startDeviceSession(
  client: Client,
  userId: string,
  userRole: Role,
  device: DeviceInfo,
  tokenExpiresAt: Date,
  req: Request,
): Promise<string> {
  const now = new Date();
  // Checked *before* the upsert specifically to know create-vs-update - a genuinely new
  // device for this user is exactly the "new device sign-in" security-alert trigger
  // (Phase 13 suspicious-login detection). The upsert itself can't tell us which branch
  // it took.
  const existing = await client.deviceSession.findUnique({
    where: { userId_deviceId: { userId, deviceId: device.deviceId } },
    select: { id: true },
  });

  const session = await client.deviceSession.upsert({
    where: { userId_deviceId: { userId, deviceId: device.deviceId } },
    update: {
      deviceType: device.deviceType,
      lastLoginAt: now,
      tokenIssuedAt: now,
      tokenExpiresAt,
      isRevoked: false,
      userAgent: req.get('user-agent') ?? undefined,
      ip: req.ip,
    },
    create: {
      userId,
      deviceId: device.deviceId,
      deviceType: device.deviceType,
      lastLoginAt: now,
      tokenIssuedAt: now,
      tokenExpiresAt,
      userAgent: req.get('user-agent') ?? undefined,
      ip: req.ip,
    },
  });

  if (!existing) {
    // Best-effort, and never for the very first device (see the two callers - signup
    // always creates the account's first DeviceSession, which is expected, not
    // suspicious). AuditLogger already gets an unconditional 'auth.login' entry
    // elsewhere; this is specifically the user-facing security alert.
    const deviceCount = await client.deviceSession.count({ where: { userId } });
    if (deviceCount > 1) {
      await AuditLogger.record({
        actor: { id: userId, role: userRole },
        action: 'auth.new_device_login',
        entityType: 'DeviceSession',
        entityId: session.id,
        metadata: { deviceType: device.deviceType, ip: req.ip },
        req,
      });
      await NotificationService.sendSafe({
        userId,
        type: 'SECURITY_NEW_DEVICE_LOGIN',
        title: 'New device sign-in',
        body: `Your account was just signed into from a new device${req.ip ? ` (${req.ip})` : ''}. If this wasn't you, review your active sessions.`,
        payload: { deviceSessionId: session.id, deviceType: device.deviceType },
      });
    }
  }

  return session.id;
}

/** Called on every silent token refresh - only moves tokenIssuedAt/tokenExpiresAt, never lastLoginAt. */
export async function continueDeviceSession(client: Client, deviceSessionId: string, tokenExpiresAt: Date): Promise<void> {
  await client.deviceSession.update({
    where: { id: deviceSessionId },
    data: { tokenIssuedAt: new Date(), tokenExpiresAt },
  });
}

export async function revokeDeviceSessionByLink(client: Client, deviceSessionId: string | null): Promise<void> {
  if (!deviceSessionId) return;
  await client.deviceSession.update({ where: { id: deviceSessionId }, data: { isRevoked: true } });
}

/** Used alongside auth.service.ts's revokeAllTokensForUser - the two must always move together. */
export async function revokeAllDeviceSessionsForUser(client: Client, userId: string): Promise<void> {
  await client.deviceSession.updateMany({ where: { userId }, data: { isRevoked: true } });
}

export async function listMyDeviceSessions(userId: string) {
  return prisma.deviceSession.findMany({
    where: { userId },
    orderBy: { lastLoginAt: 'desc' },
  });
}

/** Self-service "log out this device" - scoped to the caller's own sessions, no special permission needed. */
export async function revokeMyDeviceSession(
  actor: { id: string; role: Role; companyId?: string | null },
  deviceSessionId: string,
  req: Request,
) {
  const session = await prisma.deviceSession.findFirst({ where: { id: deviceSessionId, userId: actor.id } });
  if (!session) {
    throw new AppError('Session not found', 404);
  }

  await prisma.$transaction([
    prisma.deviceSession.update({ where: { id: deviceSessionId }, data: { isRevoked: true } }),
    prisma.refreshToken.updateMany({
      where: { deviceSessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await AuditLogger.record({
    actor: { id: actor.id, role: actor.role },
    action: 'session.revoke',
    entityType: 'DeviceSession',
    entityId: deviceSessionId,
    companyId: actor.companyId,
    req,
  });
  return { ...session, isRevoked: true };
}
