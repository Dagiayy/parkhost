import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Request } from 'express';
import { CompanyStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { setDefaultPermissions } from '../../lib/permissions';
import { getUserPermissions } from '../../middleware/permission';
import { env } from '../../config/env';
import { NotificationService } from '../notifications/notifications.service';
import { generateRefreshToken, hashRefreshToken, refreshTokenExpiry, signAccessToken } from './tokens';
import {
  continueDeviceSession,
  getDeviceInfo,
  revokeAllDeviceSessionsForUser,
  revokeDeviceSessionByLink,
  startDeviceSession,
} from './deviceSession.service';
import { ChangePasswordInput, DriverSignupInput, ProviderSignupInput, UpdateProfileInput } from './auth.schemas';

export class AuthError extends Error {
  constructor(message: string, public status = 401) {
    super(message);
  }
}

const GENERIC_LOGIN_FAILURE = 'Invalid email or password';
const PASSWORD_HASH_ROUNDS = 12;

// Phase 13 failed-login monitoring - independent of authRateLimiter's IP-keyed
// throttling (middleware/rateLimit.ts), which a distributed attack against one account
// across many IPs would bypass entirely. 5 failures locks the account for 15 minutes
// regardless of source IP; a correct password during the lockout window is still refused.
const LOCKOUT_THRESHOLD = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

async function registerFailedLogin(user: { id: string; failedLoginCount: number }, req: Request): Promise<void> {
  const newCount = user.failedLoginCount + 1;
  const shouldLock = newCount >= LOCKOUT_THRESHOLD;
  const lockedUntil = shouldLock ? new Date(Date.now() + LOCKOUT_DURATION_MS) : null;

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginCount: newCount, lockedUntil: shouldLock ? lockedUntil : undefined },
  });

  if (shouldLock) {
    await AuditLogger.record({
      actor: null,
      action: 'auth.account_locked',
      entityType: 'User',
      entityId: user.id,
      metadata: { failedLoginCount: newCount, lockedUntil },
      req,
    });
    await NotificationService.sendSafe({
      userId: user.id,
      type: 'SECURITY_ACCOUNT_LOCKED',
      title: 'Account temporarily locked',
      body: `Your account was locked for ${LOCKOUT_DURATION_MS / 60000} minutes after ${newCount} failed login attempts. If this wasn't you, change your password once it unlocks.`,
      payload: { lockedUntil },
    });
  }
}

// A plain REST call to Supabase's own token-verification endpoint - deliberately not
// @supabase/supabase-js's createClient(), which eagerly constructs a Realtime client
// requiring a native WebSocket global (Node 22+); we only ever need GET /auth/v1/user,
// so pulling in the full client (and its Node-version floor) buys nothing here.
async function verifySupabaseAccessToken(accessToken: string): Promise<{ email: string; name?: string } | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;

  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      apikey: env.SUPABASE_ANON_KEY,
    },
  });
  if (!res.ok) return null;

  const body = (await res.json()) as { email?: string; user_metadata?: Record<string, unknown> };
  if (!body.email) return null;

  const metadata = body.user_metadata ?? {};
  const name =
    (typeof metadata.full_name === 'string' && metadata.full_name) ||
    (typeof metadata.name === 'string' && metadata.name) ||
    undefined;

  return { email: body.email, name };
}

export async function loginWithGoogle(data: { accessToken?: string }, req: Request) {
  if (!data.accessToken) {
    throw new AuthError('Google access token is required', 400);
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new AuthError('Google login is not configured', 500);
  }

  // The access token is opaque to us until Supabase confirms it belongs to a real,
  // signed-in session - this is what stops a caller from just POSTing an arbitrary
  // email/role in the request body and walking into any account, admin or not.
  const verified = await verifySupabaseAccessToken(data.accessToken);
  if (!verified) {
    throw new AuthError('Invalid or expired Google session', 401);
  }

  const verifiedEmail = verified.email;
  const name = verified.name || verifiedEmail.split('@')[0];

  let user = await prisma.user.findUnique({ where: { email: verifiedEmail } });

  if (!user) {
    // Google sign-in only ever creates a DRIVER. COMPANY_ADMIN (and every other
    // elevated role) may only be assigned by signupProvider or an admin re-role - see
    // CLAUDE.md §5 - never by a self-service login endpoint.
    user = await prisma.user.create({
      data: {
        email: verifiedEmail,
        name,
        passwordHash: await bcrypt.hash(randomUUID(), 12),
        role: Role.DRIVER,
        isActive: true,
        emailVerifiedAt: new Date(),
      },
    });

    await setDefaultPermissions(prisma, user.id, user.role);

    await AuditLogger.record({
      actor: { id: user.id, role: user.role },
      action: 'auth.signup.driver',
      entityType: 'User',
      entityId: user.id,
      metadata: { email: user.email, provider: 'google', role: user.role },
      req,
    });
  } else {
    // Existing account: Google login only authenticates it. Role never changes here.
    const existingPerms = await prisma.userPermission.count({ where: { userId: user.id } });
    if (existingPerms === 0) {
      await setDefaultPermissions(prisma, user.id, user.role);
    }

    if (user.failedLoginCount > 0 || user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginCount: 0, lockedUntil: null },
      });
    }
  }

  const accessToken = signAccessToken(user);
  const { token: refreshToken, hash } = generateRefreshToken();
  const expiresAt = refreshTokenExpiry();
  const deviceSessionId = await startDeviceSession(prisma, user.id, user.role, getDeviceInfo(req), expiresAt, req);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      expiresAt,
      userAgent: req.get('user-agent') ?? undefined,
      ip: req.ip,
      deviceSessionId,
    },
  });

  await AuditLogger.record({
    actor: { id: user.id, role: user.role },
    action: 'auth.login',
    entityType: 'User',
    entityId: user.id,
    companyId: user.companyId,
    req,
  });

  const permissions = Array.from(await getUserPermissions(user.id));

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      permissions,
    },
  };
}

export async function login(email: string, password: string, req: Request) {
  const user = await prisma.user.findUnique({ where: { email } });

  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    await AuditLogger.record({
      actor: { id: user.id, role: user.role },
      action: 'auth.login_blocked_locked',
      success: false,
      entityType: 'User',
      entityId: user.id,
      metadata: { email, lockedUntil: user.lockedUntil },
      req,
    });
    throw new AuthError('Account temporarily locked due to repeated failed login attempts - try again later', 423);
  }

  // Same generic error and comparable work whether the user exists or not,
  // so responses don't leak which emails are registered (user enumeration).
  const passwordHash = user?.passwordHash ?? '$2a$12$invalidsaltinvalidsaltinvalidsal';
  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!user || !passwordMatches || !user.isActive) {
    if (user) {
      await registerFailedLogin(user, req);
    }
    await AuditLogger.record({
      actor: user ? { id: user.id, role: user.role } : null,
      action: 'auth.login_failed',
      success: false,
      entityType: 'User',
      entityId: user?.id,
      metadata: { email },
      req,
    });
    throw new AuthError(GENERIC_LOGIN_FAILURE, 401);
  }

  if (user.failedLoginCount > 0 || user.lockedUntil) {
    await prisma.user.update({ where: { id: user.id }, data: { failedLoginCount: 0, lockedUntil: null } });
  }

  const accessToken = signAccessToken(user);
  const { token: refreshToken, hash } = generateRefreshToken();
  const expiresAt = refreshTokenExpiry();
  const deviceSessionId = await startDeviceSession(prisma, user.id, user.role, getDeviceInfo(req), expiresAt, req);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      expiresAt,
      userAgent: req.get('user-agent') ?? undefined,
      ip: req.ip,
      deviceSessionId,
    },
  });

  await AuditLogger.record({
    actor: { id: user.id, role: user.role },
    action: 'auth.login',
    entityType: 'User',
    entityId: user.id,
    companyId: user.companyId,
    req,
  });

  const permissions = Array.from(await getUserPermissions(user.id));

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      phone: user.phone,
      phoneVerifiedAt: user.phoneVerifiedAt,
      permissions,
    },
  };
}

export async function rotateRefreshToken(presentedToken: string, req: Request) {
  const hash = hashRefreshToken(presentedToken);
  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash: hash }, include: { user: true } });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date() || !existing.user.isActive) {
    // Reusing an already-rotated or unknown token is a strong signal of token theft.
    if (existing?.revokedAt) {
      await revokeAllTokensForUser(existing.userId);
      await AuditLogger.record({
        actor: { id: existing.userId, role: existing.user.role },
        action: 'auth.refresh_reuse_detected',
        success: false,
        entityType: 'User',
        entityId: existing.userId,
        companyId: existing.user.companyId,
        req,
      });
    } else {
      await AuditLogger.record({ actor: null, action: 'auth.refresh_failed', success: false, req });
    }
    throw new AuthError('Invalid or expired refresh token', 401);
  }

  if (existing.deviceSessionId) {
    const deviceSession = await prisma.deviceSession.findUnique({
      where: { id: existing.deviceSessionId },
      select: { lastLoginAt: true },
    });
    const sessionAgeMs = deviceSession ? Date.now() - deviceSession.lastLoginAt.getTime() : 0;
    if (deviceSession && sessionAgeMs > env.SESSION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000) {
      // Absolute session cap reached - revoke just this device's chain (not every
      // device, unlike theft-reuse detection above), so an old session on one device
      // expiring doesn't sign the user out of everything else.
      await prisma.$transaction([
        prisma.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date() } }),
        prisma.deviceSession.update({ where: { id: existing.deviceSessionId }, data: { isRevoked: true } }),
      ]);
      await AuditLogger.record({
        actor: { id: existing.userId, role: existing.user.role },
        action: 'auth.session_expired',
        entityType: 'User',
        entityId: existing.userId,
        companyId: existing.user.companyId,
        metadata: { sessionAgeDays: Math.floor(sessionAgeMs / (24 * 60 * 60 * 1000)) },
        req,
      });
      throw new AuthError('Your session has expired - please log in again', 401);
    }
  }

  const { token: newRefreshToken, hash: newHash } = generateRefreshToken();
  const newExpiresAt = refreshTokenExpiry();

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date(), replacedBy: newHash },
    }),
    prisma.refreshToken.create({
      data: {
        userId: existing.userId,
        tokenHash: newHash,
        expiresAt: newExpiresAt,
        userAgent: req.get('user-agent') ?? undefined,
        ip: req.ip,
        deviceSessionId: existing.deviceSessionId,
      },
    }),
  ]);
  // Silent refresh, not a fresh login - only tokenIssuedAt/tokenExpiresAt move, never
  // lastLoginAt. No-op for tokens issued before this migration (deviceSessionId is null).
  if (existing.deviceSessionId) {
    await continueDeviceSession(prisma, existing.deviceSessionId, newExpiresAt);
  }

  const accessToken = signAccessToken(existing.user);
  await AuditLogger.record({
    actor: { id: existing.userId, role: existing.user.role },
    action: 'auth.refresh',
    entityType: 'User',
    entityId: existing.userId,
    companyId: existing.user.companyId,
    req,
  });

  // Refetched on every refresh (not just login) - a permission grant made mid-session
  // reaches the client within one refresh cycle (~15 min), not just at next full login.
  const permissions = Array.from(await getUserPermissions(existing.userId));

  return {
    accessToken,
    refreshToken: newRefreshToken,
    user: {
      id: existing.user.id,
      name: existing.user.name,
      email: existing.user.email,
      role: existing.user.role,
      companyId: existing.user.companyId,
      phone: existing.user.phone,
      phoneVerifiedAt: existing.user.phoneVerifiedAt,
      permissions,
    },
  };
}

export async function logout(presentedToken: string | undefined, req: Request) {
  if (!presentedToken) return;
  const hash = hashRefreshToken(presentedToken);
  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash: hash }, include: { user: true } });
  if (existing && !existing.revokedAt) {
    await prisma.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });
    await revokeDeviceSessionByLink(prisma, existing.deviceSessionId);
    await AuditLogger.record({
      actor: { id: existing.userId, role: existing.user.role },
      action: 'auth.logout',
      entityType: 'User',
      entityId: existing.userId,
      companyId: existing.user.companyId,
      req,
    });
  }
}

/** Used for both account deactivation and the standalone revoke-sessions endpoints - device sessions always move with the tokens, never independently. */
export async function revokeAllTokensForUser(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  await revokeAllDeviceSessionsForUser(prisma, userId);
}

async function assertEmailAvailable(email: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AuthError('An account with this email already exists', 409);
  }
}

async function issueSession(
  user: { id: string; name: string; email: string; role: Role; companyId: string | null; phone: string | null; phoneVerifiedAt: Date | null },
  req: Request,
) {
  const accessToken = signAccessToken(user);
  const { token: refreshToken, hash } = generateRefreshToken();
  const expiresAt = refreshTokenExpiry();
  const deviceSessionId = await startDeviceSession(prisma, user.id, user.role, getDeviceInfo(req), expiresAt, req);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      expiresAt,
      userAgent: req.get('user-agent') ?? undefined,
      ip: req.ip,
      deviceSessionId,
    },
  });

  const permissions = Array.from(await getUserPermissions(user.id));

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      phone: user.phone,
      phoneVerifiedAt: user.phoneVerifiedAt,
      permissions,
    },
  };
}

export async function signupDriver(data: DriverSignupInput, req: Request) {
  await assertEmailAvailable(data.email);
  const passwordHash = await bcrypt.hash(data.password, PASSWORD_HASH_ROUNDS);

  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      name: data.name,
      phone: data.phone,
      role: Role.DRIVER,
    },
  });
  await setDefaultPermissions(prisma, user.id, Role.DRIVER);

  const session = await issueSession(user, req);
  await AuditLogger.record({
    actor: { id: user.id, role: user.role },
    action: 'auth.signup.driver',
    entityType: 'User',
    entityId: user.id,
    afterState: { email: user.email, role: user.role },
    req,
  });
  return session;
}

export async function signupProvider(data: ProviderSignupInput, req: Request) {
  await assertEmailAvailable(data.email);
  const passwordHash = await bcrypt.hash(data.password, PASSWORD_HASH_ROUNDS);

  // COMPANY_ADMIN and its owned Company are a circular reference (User.companyId ->
  // Company.id, Company.ownerId -> User.id) and User_role_companyId_check means the User
  // row can never legally exist with role=COMPANY_ADMIN and companyId=NULL, not even
  // momentarily - so companyId is generated up front and set on the very first insert,
  // relying on User.companyId's FK being DEFERRABLE INITIALLY DEFERRED (see migration
  // 20260726091500) to tolerate the Company row not existing yet until COMMIT.
  const companyId = randomUUID();

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: data.name,
        phone: data.phone,
        role: Role.COMPANY_ADMIN,
        companyId,
      },
    });

    await tx.company.create({
      data: { id: companyId, name: data.companyName, ownerId: created.id, status: CompanyStatus.PENDING },
    });
    await setDefaultPermissions(tx, created.id, Role.COMPANY_ADMIN);

    return created;
  });

  const session = await issueSession(user, req);
  await AuditLogger.record({
    actor: { id: user.id, role: user.role },
    action: 'auth.signup.provider',
    entityType: 'User',
    entityId: user.id,
    companyId: user.companyId,
    afterState: { email: user.email, role: user.role, companyId: user.companyId },
    req,
  });
  return session;
}

// Self-service profile edit (name/phone only - see auth.schemas.ts for why email/role/
// company are excluded). Anyone with a valid session can call this on themselves; no
// permission check needed since it can never touch another user's row.
export async function updateOwnProfile(actor: { id: string; role: Role }, data: UpdateProfileInput, req: Request) {
  const before = await prisma.user.findUnique({ where: { id: actor.id } });
  if (!before) {
    throw new AuthError('User not found', 404);
  }

  const updated = await prisma.user.update({
    where: { id: actor.id },
    data: { name: data.name ?? undefined, phone: data.phone ?? undefined },
  });

  await AuditLogger.record({
    actor,
    action: 'auth.profile_update',
    entityType: 'User',
    entityId: actor.id,
    companyId: updated.companyId,
    beforeState: { name: before.name, phone: before.phone },
    afterState: { name: updated.name, phone: updated.phone },
    req,
  });

  return updated;
}

// Self-service password change - requires the current password (unlike an admin-driven
// reset, this is never a way for someone else to lock the account holder out), then
// revokes every other session so a leaked-but-now-changed password can't keep a stale
// session alive elsewhere (mirrors revokeAllTokensForUser's use after refresh-reuse
// detection).
export async function changeOwnPassword(actor: { id: string; role: Role }, data: ChangePasswordInput, req: Request) {
  const user = await prisma.user.findUnique({ where: { id: actor.id } });
  if (!user) {
    throw new AuthError('User not found', 404);
  }

  const currentMatches = await bcrypt.compare(data.currentPassword, user.passwordHash);
  if (!currentMatches) {
    await AuditLogger.record({
      actor,
      action: 'auth.password_change_failed',
      success: false,
      entityType: 'User',
      entityId: actor.id,
      companyId: user.companyId,
      req,
    });
    throw new AuthError('Current password is incorrect', 401);
  }

  const passwordHash = await bcrypt.hash(data.newPassword, PASSWORD_HASH_ROUNDS);
  await prisma.user.update({ where: { id: actor.id }, data: { passwordHash } });
  // Revokes every refresh token AND device session for this user (see
  // revokeAllTokensForUser above) - the current access token stays valid until it
  // naturally expires (short TTL), but nothing can silently refresh past that anymore.
  await revokeAllTokensForUser(actor.id);

  await AuditLogger.record({
    actor,
    action: 'auth.password_change',
    entityType: 'User',
    entityId: actor.id,
    companyId: user.companyId,
    req,
  });
}
