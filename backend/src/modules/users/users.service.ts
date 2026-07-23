import bcrypt from 'bcryptjs';
import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { revokeAllTokensForUser } from '../auth/auth.service';
import { CreateAttendantInput, ListAllUsersQuery, UpdateUserRoleInput } from './users.schemas';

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

export async function createAttendant(
  provider: { id: string; companyId?: string | null },
  data: CreateAttendantInput,
  req: Request,
) {
  if (!provider.companyId) {
    throw new AppError('Your provider account has no company on record', 409);
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(data.password, PASSWORD_HASH_ROUNDS);
  const attendant = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash,
      name: data.name,
      phone: data.phone,
      role: Role.ATTENDANT,
      companyId: provider.companyId,
    },
    select: publicUserSelect,
  });

  await recordAudit({
    userId: provider.id,
    action: 'users.attendant.create',
    success: true,
    req,
    metadata: { attendantId: attendant.id },
  });

  return attendant;
}

export async function listCompanyAttendants(companyId: string) {
  return prisma.user.findMany({
    where: { companyId, role: Role.ATTENDANT },
    orderBy: { createdAt: 'desc' },
    select: publicUserSelect,
  });
}

async function getCompanyAttendantOrThrow(companyId: string, attendantId: string) {
  const attendant = await prisma.user.findFirst({
    where: { id: attendantId, companyId, role: Role.ATTENDANT },
  });
  if (!attendant) {
    throw new AppError('Attendant not found', 404);
  }
  return attendant;
}

export async function deactivateCompanyAttendant(
  provider: { id: string; companyId?: string | null },
  attendantId: string,
  req: Request,
) {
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

  await recordAudit({
    userId: provider.id,
    action: 'users.attendant.deactivate',
    success: true,
    req,
    metadata: { attendantId },
  });

  return updated;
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

export async function deactivateUserAsAdmin(adminId: string, userId: string, req: Request) {
  await getUserOrThrow(userId);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive: false },
    select: publicUserSelect,
  });
  await revokeAllTokensForUser(userId);

  await recordAudit({
    userId: adminId,
    action: 'users.admin.deactivate',
    success: true,
    req,
    metadata: { targetUserId: userId },
  });

  return updated;
}

export async function updateUserRole(adminId: string, userId: string, data: UpdateUserRoleInput, req: Request) {
  const before = await getUserOrThrow(userId);

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { role: data.role },
    select: publicUserSelect,
  });

  await recordAudit({
    userId: adminId,
    action: 'users.admin.updateRole',
    success: true,
    req,
    metadata: { targetUserId: userId, before: before.role, after: data.role },
  });

  return updated;
}
