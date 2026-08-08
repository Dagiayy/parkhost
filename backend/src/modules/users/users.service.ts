import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { BookingStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { generateLoginCode, generatePin } from '../../lib/credentials';
import { isCompanyScopedRole } from '../../lib/roles';
import { setDefaultPermissions } from '../../lib/permissions';
import { getUserPermissions, invalidateUserPermissionsCache } from '../../middleware/permission';
import { assertCompanyActive } from '../companies/companies.service';
import { revokeAllTokensForUser } from '../auth/auth.service';
import {
  CreateAttendantInput,
  CreateUserNoteInput,
  ListAllUsersQuery,
  UpdateUserPermissionsInput,
  UpdateUserRoleInput,
  UserStatsQuery,
} from './users.schemas';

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

// Richer than publicUserSelect - the list table now shows verification status, a
// representative vehicle, and a booking count alongside the base fields.
const listUserSelect = {
  ...publicUserSelect,
  phoneVerifiedAt: true,
  emailVerifiedAt: true,
  vehicles: { take: 1, orderBy: { isDefault: 'desc' as const }, select: { plateNumber: true, vehicleType: true } },
  _count: { select: { bookings: true } },
} satisfies Prisma.UserSelect;

export async function listAllUsers(query: ListAllUsersQuery) {
  const { role, page, pageSize, search, isActive, phoneVerified, hasActiveBooking, createdFrom, createdTo, sortBy, sortDir } = query;

  const activeBookingFilter = { bookings: { some: { status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN] } } } };
  const where: Prisma.UserWhereInput = {
    ...(role ? { role } : {}),
    ...(isActive !== undefined ? { isActive } : {}),
    ...(phoneVerified !== undefined ? { phoneVerifiedAt: phoneVerified ? { not: null } : null } : {}),
    ...(hasActiveBooking === true ? activeBookingFilter : {}),
    ...(hasActiveBooking === false ? { NOT: activeBookingFilter } : {}),
    ...(createdFrom || createdTo
      ? { createdAt: { ...(createdFrom ? { gte: createdFrom } : {}), ...(createdTo ? { lte: createdTo } : {}) } }
      : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
            { vehicles: { some: { plateNumber: { contains: search, mode: 'insensitive' } } } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.UserOrderByWithRelationInput =
    sortBy === 'totalBookings' ? { bookings: { _count: sortDir } } : { createdAt: sortDir };

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: listUserSelect,
    }),
    prisma.user.count({ where }),
  ]);

  return { users, total, page, pageSize };
}

/**
 * The 8 summary stats CLAUDE.md's user-management enhancement calls for - all real
 * aggregates, nothing approximated. "Outstanding Issues" counts a driver as flagged if
 * they have any Incident they reported that isn't RESOLVED yet (OPEN/ASSIGNED/IN_REVIEW/
 * ESCALATED/REOPENED all count - a reopened dispute is still outstanding).
 */
export async function getUserStats(query: UserStatsQuery) {
  const { role } = query;
  const base: Prisma.UserWhereInput = role ? { role } : {};
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    total,
    active,
    suspended,
    newThisWeek,
    newThisMonth,
    phoneVerified,
    phoneUnverified,
    withActiveBookings,
    withOutstandingIssues,
  ] = await Promise.all([
    prisma.user.count({ where: base }),
    prisma.user.count({ where: { ...base, isActive: true } }),
    prisma.user.count({ where: { ...base, isActive: false } }),
    prisma.user.count({ where: { ...base, createdAt: { gte: weekAgo } } }),
    prisma.user.count({ where: { ...base, createdAt: { gte: monthAgo } } }),
    prisma.user.count({ where: { ...base, phoneVerifiedAt: { not: null } } }),
    prisma.user.count({ where: { ...base, phoneVerifiedAt: null } }),
    prisma.user.count({ where: { ...base, bookings: { some: { status: { in: [BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN] } } } } }),
    prisma.user.count({ where: { ...base, incidentsReported: { some: { status: { not: 'RESOLVED' } } } } }),
  ]);

  return { total, active, suspended, newThisWeek, newThisMonth, phoneVerified, phoneUnverified, withActiveBookings, withOutstandingIssues };
}

/**
 * Full admin-facing profile: base fields plus every real aggregate CLAUDE.md's detail-page
 * enhancement asks for (booking/payment/review/incident stats). Deliberately omits
 * anything not modeled anywhere in this codebase - risk score, loyalty level, promotional
 * credits, duplicate-account detection - rather than fabricating placeholder values for
 * them; the frontend shows an honest "not available" instead.
 */
export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...publicUserSelect,
      phoneVerifiedAt: true,
      emailVerifiedAt: true,
      preferredLanguage: true,
      emergencyContactName: true,
      emergencyContactPhone: true,
      failedLoginCount: true,
      lockedUntil: true,
      updatedAt: true,
      vehicles: { orderBy: { isDefault: 'desc' }, select: { id: true, plateNumber: true, vehicleType: true, isDefault: true, createdAt: true } },
    },
  });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const [bookingsByStatus, completedAgg, mostUsedFacilityRow, payments, reviewAgg, incidentsByStatus] = await Promise.all([
    prisma.booking.groupBy({ by: ['status'], where: { driverId: userId }, _count: true }),
    prisma.booking.aggregate({ where: { driverId: userId, status: BookingStatus.COMPLETED }, _avg: { total: true } }),
    prisma.booking.groupBy({ by: ['facilityId'], where: { driverId: userId }, _count: true, orderBy: { _count: { facilityId: 'desc' } }, take: 1 }),
    prisma.payment.findMany({
      where: { booking: { driverId: userId } },
      select: { method: true, amount: true, status: true, refundRequests: { select: { status: true, amount: true } } },
    }),
    prisma.review.aggregate({ where: { driverId: userId }, _avg: { rating: true }, _count: true }),
    prisma.incident.groupBy({ by: ['status'], where: { reporterId: userId }, _count: true }),
  ]);

  const totalBookings = bookingsByStatus.reduce((sum, row) => sum + row._count, 0);
  const bookingCounts = Object.fromEntries(bookingsByStatus.map((row) => [row.status, row._count])) as Partial<Record<BookingStatus, number>>;
  const completedCount = bookingCounts.COMPLETED ?? 0;

  const mostUsedFacility = mostUsedFacilityRow[0]
    ? await prisma.facility.findUnique({ where: { id: mostUsedFacilityRow[0].facilityId }, select: { id: true, name: true } })
    : null;

  const successfulPayments = payments.filter((p) => p.status === 'SUCCESSFUL');
  const totalSpent = successfulPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  const spentByMethod = successfulPayments.reduce<Record<string, number>>((acc, p) => {
    acc[p.method] = (acc[p.method] ?? 0) + Number(p.amount);
    return acc;
  }, {});
  const refunds = payments.flatMap((p) => p.refundRequests);

  const incidentCounts = Object.fromEntries(incidentsByStatus.map((row) => [row.status, row._count])) as Partial<Record<string, number>>;
  const totalIncidents = incidentsByStatus.reduce((sum, row) => sum + row._count, 0);
  const resolvedIncidents = incidentCounts.RESOLVED ?? 0;

  return {
    user,
    bookingStats: {
      total: totalBookings,
      byStatus: bookingCounts,
      completed: completedCount,
      cancelled: bookingCounts.CANCELLED ?? 0,
      noShow: bookingCounts.NO_SHOW ?? 0,
      // Of bookings that ever reached a payment-confirmed state (excludes PENDING_PAYMENT,
      // which never became a real reservation), the share that completed successfully.
      successRate: totalBookings - (bookingCounts.PENDING_PAYMENT ?? 0) > 0
        ? completedCount / (totalBookings - (bookingCounts.PENDING_PAYMENT ?? 0))
        : null,
      averageBookingValue: completedAgg._avg.total ? Number(completedAgg._avg.total) : null,
      mostUsedFacility,
    },
    paymentStats: {
      totalSpent,
      spentByMethod,
      refundCount: refunds.length,
      refundedAmount: refunds.filter((r) => r.status === 'APPROVED').reduce((sum, r) => sum + Number(r.amount), 0),
    },
    reviewStats: {
      count: reviewAgg._count,
      averageRatingGiven: reviewAgg._avg.rating ? Number(reviewAgg._avg.rating) : null,
    },
    incidentStats: {
      total: totalIncidents,
      open: totalIncidents - resolvedIncidents,
      resolved: resolvedIncidents,
    },
  };
}

export async function listUserNotes(userId: string) {
  return prisma.userNote.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: { author: { select: { id: true, name: true, email: true } } },
  });
}

export async function addUserNote(admin: { id: string; role: Role }, userId: string, data: CreateUserNoteInput, req: Request) {
  await getUserOrThrow(userId);
  const note = await prisma.userNote.create({
    data: { userId, authorId: admin.id, note: data.note },
    include: { author: { select: { id: true, name: true, email: true } } },
  });

  await AuditLogger.record({
    actor: admin,
    action: 'user.note_add',
    entityType: 'User',
    entityId: userId,
    afterState: { noteId: note.id },
    req,
  });

  return note;
}

export async function activateUserAsAdmin(admin: { id: string; role: Role }, userId: string, req: Request) {
  const target = await getUserOrThrow(userId);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive: true },
    select: publicUserSelect,
  });

  await AuditLogger.record({
    actor: admin,
    action: 'user.activate',
    entityType: 'User',
    entityId: userId,
    companyId: target.companyId,
    beforeState: { isActive: false },
    afterState: { isActive: true },
    req,
  });

  return updated;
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
  await invalidateUserPermissionsCache(userId);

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
