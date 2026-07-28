import bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { env } from '../../config/env';
import { getNotificationSender } from '../../lib/notify';

const OTP_LENGTH = 6;
const OTP_TTL_MINUTES = 10;
const MAX_VERIFY_ATTEMPTS = 5;

// Demo-only bypass code (CLAUDE.md Phase 3: "for now implement the feature but it
// should be demo or there should be one sample OTP to test") - there's no real SMS
// gateway integrated yet (see lib/notify/logSender.ts, which just logs), so this lets
// the flow be exercised end to end without reading server logs. The `env.APP_ENV !==
// 'production'` guard below is the only thing standing between this and a permanent
// backdoor - never remove it, and never widen it to NODE_ENV (staging runs
// NODE_ENV=production but must still be treated as non-production here).
const DEMO_BYPASS_OTP = '000000';

function generateOtpCode(): string {
  return String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');
}

type OtpActor = { id: string; role: Role; companyId?: string };

/**
 * Issues a fresh 6-digit OTP against the phone number already on file (there's no
 * "verify this new number" flow yet - just "prove you own the number your account
 * already has"). A new request supersedes any earlier unconsumed code for the same
 * user, so at most one code is ever valid at a time.
 */
export async function requestPhoneOtp(actor: OtpActor, req: Request): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { phone: true } });
  if (!user?.phone) {
    throw new AppError('Add a phone number to your account before requesting a verification code', 409);
  }

  const code = generateOtpCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  await prisma.$transaction([
    prisma.phoneOtp.deleteMany({ where: { userId: actor.id, consumedAt: null } }),
    prisma.phoneOtp.create({ data: { userId: actor.id, codeHash, expiresAt } }),
  ]);

  await getNotificationSender().send({
    channel: 'sms',
    to: user.phone,
    message: `Your ParkSpot verification code is ${code}. It expires in ${OTP_TTL_MINUTES} minutes.`,
  });

  await AuditLogger.record({
    actor,
    action: 'auth.phone_otp_requested',
    entityType: 'User',
    entityId: actor.id,
    companyId: actor.companyId ?? null,
    req,
  });
}

/** Post-auth confirmation, not a login step (requireAuth already ran) - marks the caller's own phoneVerifiedAt. */
export async function verifyPhoneOtp(actor: OtpActor, code: string, req: Request): Promise<void> {
  if (env.APP_ENV !== 'production' && code === DEMO_BYPASS_OTP) {
    await prisma.user.update({ where: { id: actor.id }, data: { phoneVerifiedAt: new Date() } });
    await AuditLogger.record({
      actor,
      action: 'auth.phone_otp_verified',
      entityType: 'User',
      entityId: actor.id,
      companyId: actor.companyId ?? null,
      metadata: { demoBypass: true },
      req,
    });
    return;
  }

  const otp = await prisma.phoneOtp.findFirst({
    where: { userId: actor.id, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });

  const matches = otp && otp.expiresAt >= new Date() && otp.attempts < MAX_VERIFY_ATTEMPTS
    ? await bcrypt.compare(code, otp.codeHash)
    : false;

  if (!matches) {
    if (otp) {
      await prisma.phoneOtp.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
    }
    await AuditLogger.record({
      actor,
      action: 'auth.phone_otp_failed',
      success: false,
      entityType: 'User',
      entityId: actor.id,
      companyId: actor.companyId ?? null,
      req,
    });
    throw new AppError('Invalid or expired verification code', 401);
  }
  // Unreachable in practice - `matches` can only be true when `otp` was non-null above -
  // but TS can't carry that narrowing across the `matches` boolean, so this satisfies it.
  if (!otp) {
    throw new AppError('Invalid or expired verification code', 401);
  }

  await prisma.$transaction([
    prisma.phoneOtp.update({ where: { id: otp.id }, data: { consumedAt: new Date() } }),
    prisma.user.update({ where: { id: actor.id }, data: { phoneVerifiedAt: new Date() } }),
  ]);

  await AuditLogger.record({
    actor,
    action: 'auth.phone_otp_verified',
    entityType: 'User',
    entityId: actor.id,
    companyId: actor.companyId ?? null,
    req,
  });
}
