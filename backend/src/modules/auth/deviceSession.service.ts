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

  // Was this upsert a create or an update? The upsert result alone can't say, and a
  // separate findUnique-before-upsert to know cost a full extra network round trip on
  // every single login just to feed a best-effort security alert. createdAt and updatedAt
  // are both set to the same server-computed "now" only on insert (@default(now()) /
  // @updatedAt) - on an update, createdAt keeps its original, older value, so a gap under
  // a couple seconds between them reliably means "just created."
  const isNewDevice = Math.abs(session.createdAt.getTime() - session.updatedAt.getTime()) < 2000;

  if (isNewDevice) {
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

/**
 * Self-service "sign out of all other devices" (security settings). The access token
 * carries no deviceSessionId claim (see tokens.ts's AccessTokenPayload), so "which
 * session is *this* one" is identified the same way every other endpoint identifies a
 * device - the X-Device-Id header (see getDeviceInfo) - rather than adding a new JWT
 * field. If the current device has no DeviceSession row yet (header missing/unrecognized),
 * this is a safe no-op rather than guessing and possibly revoking the caller's own session.
 */
export async function revokeOtherDeviceSessions(client: Client, userId: string, currentDeviceId: string): Promise<number> {
  const current = await client.deviceSession.findUnique({
    where: { userId_deviceId: { userId, deviceId: currentDeviceId } },
    select: { id: true },
  });
  if (!current) return 0;

  const others = await client.deviceSession.findMany({
    where: { userId, id: { not: current.id }, isRevoked: false },
    select: { id: true },
  });
  if (others.length === 0) return 0;

  const otherIds = others.map((s) => s.id);
  await client.deviceSession.updateMany({ where: { id: { in: otherIds } }, data: { isRevoked: true } });
  await client.refreshToken.updateMany({
    where: { deviceSessionId: { in: otherIds }, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  return otherIds.length;
}

/**
 * Best-effort, honest label derived from the real stored User-Agent - never invented.
 * Falls back to a generic per-platform label when the UA is missing or doesn't match a
 * known pattern, rather than guessing at a device model we can't actually confirm.
 */
function deriveDeviceName(userAgent: string | null, deviceType: DeviceType): string {
  if (!userAgent) {
    return deviceType === 'IOS' ? 'iOS Device' : deviceType === 'ANDROID' ? 'Android Device' : 'Web Browser';
  }

  if (deviceType === 'IOS') {
    if (/iPad/i.test(userAgent)) return 'iPad';
    if (/iPhone/i.test(userAgent)) return 'iPhone';
    return 'iOS Device';
  }

  if (deviceType === 'ANDROID') {
    // Android UAs typically look like "...; Pixel 7 Build/..." or "...; SM-G991B)...".
    const match = userAgent.match(/;\s*([^;()]+?)\s*(?:Build\/|\))/);
    return match?.[1]?.trim() || 'Android Device';
  }

  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Chrome\//.test(userAgent)
      ? 'Chrome'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : null;
  const os = /Windows/.test(userAgent)
    ? 'Windows'
    : /Mac OS X/.test(userAgent)
      ? 'Mac'
      : /Linux/.test(userAgent)
        ? 'Linux'
        : null;

  if (browser && os) return `${browser} on ${os}`;
  return browser ?? 'Web Browser';
}

export async function listMyDeviceSessions(userId: string) {
  const sessions = await prisma.deviceSession.findMany({
    where: { userId },
    orderBy: { lastLoginAt: 'desc' },
  });
  return sessions.map((s) => ({ ...s, deviceName: deriveDeviceName(s.userAgent, s.deviceType) }));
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

/** Self-service "sign out of all other devices" - scoped to the caller's own sessions, no special permission needed. */
export async function revokeOtherSessionsForCaller(
  actor: { id: string; role: Role; companyId?: string | null },
  currentDeviceId: string,
  req: Request,
) {
  const revokedCount = await revokeOtherDeviceSessions(prisma, actor.id, currentDeviceId);

  await AuditLogger.record({
    actor: { id: actor.id, role: actor.role },
    action: 'session.revoke_others',
    entityType: 'User',
    entityId: actor.id,
    companyId: actor.companyId,
    metadata: { revokedCount },
    req,
  });
  return { revokedCount };
}
