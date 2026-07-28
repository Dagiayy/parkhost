import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { generateLoginCode, generatePin } from '../../lib/credentials';
import { isCompanyScopedRole } from '../../lib/roles';
import { setDefaultPermissions } from '../../lib/permissions';
import { getUserPermissions } from '../../middleware/permission';
import { assertCompanyActive } from '../companies/companies.service';
import { revokeAllTokensForUser } from '../auth/auth.service';
import { CreateAttendantInput, ListAllUsersQuery, UpdateUserPermissionsInput, UpdateUserRoleInput } from './users.schemas';

const PASSWORD_HASH_ROUNDS = 12;

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  companyId: true,
  isActive: true,
  createdAt: true,
} as const;

type ProviderActor = { id: string; role: Role; companyId?: string | null };

/**
 * `provider.companyId` is the only source of the new attendant's companyId -
 * CreateAttendantInput has no companyId field at all (see users.schemas.ts), so there's
 * nothing for a manager to override even if they tried. A manager can never create an
 * attendant outside their own company because there's no input path that lets them try.
 */
export async function createAttendant(provider: ProviderActor, data: CreateAttendantInput, req: Request) {
  if (!provider.companyId) {
    throw new AppError('Your provider account has no company on record', 409);
  }
  await assertCompanyActive(provider.companyId);

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  // Both server-generated, never client-supplied (CreateAttendantInput has no
  // password/pin field) - the manager never sets or sees either until they're returned
  // once, right here, for them to relay to the attendant. Never logged or stored in
  // plaintext. loginCode is the real login credential; pin is the separate, weaker,
  // post-auth shift-start confirmation (see lib/credentials.ts, pin.service.ts).
  const loginCode = generateLoginCode();
  const pin = generatePin();
  const [passwordHash, pinHash] = await Promise.all([
    bcrypt.hash(loginCode, PASSWORD_HASH_ROUNDS),
    bcrypt.hash(pin, PASSWORD_HASH_ROUNDS),
  ]);

  const attendant = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      pinHash,
      name: data.name,
      phone: data.phone,
      role: Role.ONFIELD_ATTENDANT,
      companyId: provider.companyId,
    },
    select: publicUserSelect,
  });
  await setDefaultPermissions(prisma, attendant.id, Role.ONFIELD_ATTENDANT);

  await AuditLogger.record({
    actor: provider,
    action: 'attendant.create',
    entityType: 'User',
    entityId: attendant.id,
    companyId: provider.companyId,
    // The generated credentials are deliberately never part of this - an audit row
    // isn't a secrets store, same reasoning as not storing them in plaintext on the User row.
    afterState: { email: attendant.email, role: attendant.role },
    req,
  });

  return { attendant, loginCode, pin };
}

export async function listCompanyAttendants(companyId: string) {
  return prisma.user.findMany({
    where: { companyId, role: Role.ONFIELD_ATTENDANT },
    orderBy: { createdAt: 'desc' },
    select: publicUserSelect,
  });
}

async function getCompanyAttendantOrThrow(companyId: string, attendantId: string) {
  const attendant = await prisma.user.findFirst({
    where: { id: attendantId, companyId, role: Role.ONFIELD_ATTENDANT },
  });
  if (!attendant) {
    throw new AppError('Attendant not found', 404);
  }
  return attendant;
}

export async function deactivateCompanyAttendant(provider: ProviderActor, attendantId: string, req: Request) {
  if (!provider.companyId) {
    throw new AppError('Your provider account has no company on record', 409);
  }
  await getCompanyAttendantOrThrow(provider.companyId, attendantId);

  const updated = await prisma.user.update({
    where: { id: attendantId },
    data: { isActive: false },
    select: publicUserSelect,
  });
  await revokeAllTokensForUser(attendantId);

  await AuditLogger.record({
    actor: provider,
    action: 'user.suspend',
    entityType: 'User',
    entityId: attendantId,
    companyId: provider.companyId,
    beforeState: { isActive: true },
    afterState: { isActive: false },
    req,
  });

  return updated;
}

/**
 * Revokes an attendant's active sessions without deactivating their account - the
 * building block "reset attendant PIN" (Phase 1, once PIN auth exists) needs: a PIN
 * reset must force every existing session to re-authenticate, but the attendant should
 * still be able to log back in immediately with the new PIN. deactivateCompanyAttendant
 * above is the wrong tool for that (it also disables the account).
 */
export async function revokeAttendantSessions(provider: ProviderActor, attendantId: string, req: Request): Promise<void> {
  if (!provider.companyId) {
    throw new AppError('Your provider account has no company on record', 409);
  }
  await getCompanyAttendantOrThrow(provider.companyId, attendantId);

  await revokeAllTokensForUser(attendantId);

  await AuditLogger.record({
    actor: provider,
    action: 'user.session_revoke',
    entityType: 'User',
    entityId: attendantId,
    companyId: provider.companyId,
    req,
  });
}

async function getUserOrThrow(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user;
}

export async function listAllUsers(query: ListAllUsersQuery) {
  const { role, page, pageSize } = query;
  const where = role ? { role } : undefined;

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: publicUserSelect,
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total, page, pageSize };
}

export async function deactivateUserAsAdmin(admin: { id: string; role: Role }, userId: string, req: Request) {
  const target = await getUserOrThrow(userId);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive: false },
    select: publicUserSelect,
  });
  await revokeAllTokensForUser(userId);

  await AuditLogger.record({
    actor: admin,
    action: 'user.suspend',
    entityType: 'User',
    entityId: userId,
    companyId: target.companyId,
    beforeState: { isActive: true },
    afterState: { isActive: false },
    req,
  });

  return updated;
}

/** Phase 13's suspicious-login handling: force any user's active sessions to re-authenticate without deactivating them. */
export async function revokeUserSessionsAsAdmin(admin: { id: string; role: Role }, userId: string, req: Request): Promise<void> {
  const target = await getUserOrThrow(userId);
  await revokeAllTokensForUser(userId);

  await AuditLogger.record({
    actor: admin,
    action: 'user.session_revoke',
    entityType: 'User',
    entityId: userId,
    companyId: target.companyId,
    req,
  });
}

export async function updateUserRole(admin: { id: string; role: Role }, userId: string, data: UpdateUserRoleInput, req: Request) {
  const before = await getUserOrThrow(userId);

  // COMPANY_ADMIN specifically can never be set here, even when the user already has a
  // companyId: becoming a company admin means *owning* a company (Company.ownerId is
  // unique, and User_one_company_admin_per_company enforces at most one COMPANY_ADMIN per
  // companyId), and this endpoint has no way to create/reassign that ownership - only
  // signupProvider does, atomically. Flipping role here without touching Company.ownerId
  // would either violate the unique index or silently misrepresent who owns what.
  if (data.role === Role.COMPANY_ADMIN) {
    throw new AppError('Cannot set role to COMPANY_ADMIN here - company admins are created via provider signup, not a role change', 409);
  }

  // This endpoint only ever touches `role`, never `companyId` - so a target role has to
  // already be consistent with whatever company the user currently has, or the DB's
  // User_role_companyId_check constraint rejects the write. Checked here first for a
  // clean 409 instead of a raw Postgres constraint-violation error reaching the client.
  const targetNeedsCompany = isCompanyScopedRole(data.role);
  const hasCompany = before.companyId !== null;
  if (targetNeedsCompany && !hasCompany) {
    throw new AppError(`Cannot set role to ${data.role} - this user has no company on record`, 409);
  }
  if (!targetNeedsCompany && hasCompany) {
    throw new AppError(
      `Cannot set role to ${data.role} while this user still has a company on record - remove them from their company first`,
      409,
    );
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { role: data.role },
    select: publicUserSelect,
  });
  // Without this, a demoted SUPER_ADMIN (or anyone else re-roled here) would silently
  // keep whatever permission rows their old role granted - a real privilege-escalation
  // gap, not a cosmetic one. There's no per-user custom-permission override to preserve
  // yet (nothing grants outside of role defaults today), so a full reset is correct.
  await setDefaultPermissions(prisma, userId, data.role);

  await AuditLogger.record({
    actor: admin,
    action: 'user.role_change',
    entityType: 'User',
    entityId: userId,
    companyId: before.companyId,
    beforeState: { role: before.role },
    afterState: { role: data.role },
    req,
  });

  return updated;
}

export async function getUserPermissionsAsAdmin(userId: string) {
  await getUserOrThrow(userId);
  const granted = await getUserPermissions(userId);
  return { permissions: Array.from(granted) };
}

/**
 * Full replace (delete then insert), same shape as setDefaultPermissions - this is the
 * one place a SUPER_ADMIN hand-tunes an individual's grants away from their role's
 * defaults. SUPER_ADMIN targets are refused: they already hold all 8 permissions via
 * ROLE_DEFAULT_PERMISSIONS, and letting this endpoint narrow that set would create a
 * SUPER_ADMIN account that's silently missing platform access - a footgun with no
 * legitimate use case today.
 */
export async function updateUserPermissions(
  admin: { id: string; role: Role },
  userId: string,
  data: UpdateUserPermissionsInput,
  req: Request,
) {
  const target = await getUserOrThrow(userId);
  if (target.role === Role.SUPER_ADMIN) {
    throw new AppError('Cannot edit a Super Admin\'s permissions - they always hold every permission', 409);
  }

  const before = await getUserPermissions(userId);
  const after = new Set(data.permissions);

  await prisma.$transaction(async (tx) => {
    await tx.userPermission.deleteMany({ where: { userId } });
    if (data.permissions.length > 0) {
      await tx.userPermission.createMany({
        data: Array.from(after).map((permission) => ({ userId, permission })),
      });
    }
  });

  await AuditLogger.record({
    actor: admin,
    action: 'user.permissions_update',
    entityType: 'User',
    entityId: userId,
    companyId: target.companyId,
    beforeState: { permissions: Array.from(before).sort() },
    afterState: { permissions: Array.from(after).sort() },
    req,
  });

  return { permissions: Array.from(after) };
}
