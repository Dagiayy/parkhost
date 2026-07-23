import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { recordAudit } from '../../lib/audit';
import { generateRefreshToken, hashRefreshToken, refreshTokenExpiry, signAccessToken } from './tokens';
import { DriverSignupInput, ProviderSignupInput } from './auth.schemas';

export class AuthError extends Error {
  constructor(message: string, public status = 401) {
    super(message);
  }
}

const GENERIC_LOGIN_FAILURE = 'Invalid email or password';
const PASSWORD_HASH_ROUNDS = 12;

export async function login(email: string, password: string, req: Request) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Same generic error and comparable work whether the user exists or not,
  // so responses don't leak which emails are registered (user enumeration).
  const passwordHash = user?.passwordHash ?? '$2a$12$invalidsaltinvalidsaltinvalidsal';
  const passwordMatches = await bcrypt.compare(password, passwordHash);

  if (!user || !passwordMatches || !user.isActive) {
    await recordAudit({ userId: user?.id, action: 'auth.login', success: false, req, metadata: { email } });
    throw new AuthError(GENERIC_LOGIN_FAILURE, 401);
  }

  const accessToken = signAccessToken(user);
  const { token: refreshToken, hash } = generateRefreshToken();

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      expiresAt: refreshTokenExpiry(),
      userAgent: req.get('user-agent') ?? undefined,
      ip: req.ip,
    },
  });

  await recordAudit({ userId: user.id, action: 'auth.login', success: true, req });

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, companyId: user.companyId },
  };
}

export async function rotateRefreshToken(presentedToken: string, req: Request) {
  const hash = hashRefreshToken(presentedToken);
  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash: hash }, include: { user: true } });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date() || !existing.user.isActive) {
    // Reusing an already-rotated or unknown token is a strong signal of token theft.
    if (existing?.revokedAt) {
      await revokeAllTokensForUser(existing.userId);
      await recordAudit({ userId: existing.userId, action: 'auth.refresh_reuse_detected', success: false, req });
    } else {
      await recordAudit({ action: 'auth.refresh', success: false, req });
    }
    throw new AuthError('Invalid or expired refresh token', 401);
  }

  const { token: newRefreshToken, hash: newHash } = generateRefreshToken();

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date(), replacedBy: newHash },
    }),
    prisma.refreshToken.create({
      data: {
        userId: existing.userId,
        tokenHash: newHash,
        expiresAt: refreshTokenExpiry(),
        userAgent: req.get('user-agent') ?? undefined,
        ip: req.ip,
      },
    }),
  ]);

  const accessToken = signAccessToken(existing.user);
  await recordAudit({ userId: existing.userId, action: 'auth.refresh', success: true, req });

  return {
    accessToken,
    refreshToken: newRefreshToken,
    user: {
      id: existing.user.id,
      name: existing.user.name,
      email: existing.user.email,
      role: existing.user.role,
      companyId: existing.user.companyId,
    },
  };
}

export async function logout(presentedToken: string | undefined, req: Request) {
  if (!presentedToken) return;
  const hash = hashRefreshToken(presentedToken);
  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash: hash } });
  if (existing && !existing.revokedAt) {
    await prisma.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });
    await recordAudit({ userId: existing.userId, action: 'auth.logout', success: true, req });
  }
}

export async function revokeAllTokensForUser(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

async function assertEmailAvailable(email: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AuthError('An account with this email already exists', 409);
  }
}

async function issueSession(
  user: { id: string; name: string; email: string; role: Role; companyId: string | null },
  req: Request,
) {
  const accessToken = signAccessToken(user);
  const { token: refreshToken, hash } = generateRefreshToken();

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hash,
      expiresAt: refreshTokenExpiry(),
      userAgent: req.get('user-agent') ?? undefined,
      ip: req.ip,
    },
  });

  return {
    accessToken,
    refreshToken,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, companyId: user.companyId },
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

  const session = await issueSession(user, req);
  await recordAudit({ userId: user.id, action: 'auth.signup.driver', success: true, req });
  return session;
}

export async function signupProvider(data: ProviderSignupInput, req: Request) {
  await assertEmailAvailable(data.email);
  const passwordHash = await bcrypt.hash(data.password, PASSWORD_HASH_ROUNDS);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: data.name,
        phone: data.phone,
        role: Role.PROVIDER,
      },
    });

    const company = await tx.company.create({
      data: { name: data.companyName, ownerId: created.id },
    });

    return tx.user.update({
      where: { id: created.id },
      data: { companyId: company.id },
    });
  });

  const session = await issueSession(user, req);
  await recordAudit({ userId: user.id, action: 'auth.signup.provider', success: true, req });
  return session;
}
