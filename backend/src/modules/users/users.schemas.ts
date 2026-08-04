import { z } from 'zod';
import { Permission, Role } from '@prisma/client';

// Deliberately no `password` field - the attendant's initial login code is generated
// server-side (see lib/credentials.ts), never client-supplied. Deliberately no
// `companyId` field either - always derived from the authenticated manager's own
// session, never accepted from the request (see users.service.ts::createAttendant).
export const createAttendantSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(1).max(30).optional(),
});

export type CreateAttendantInput = z.infer<typeof createAttendantSchema>;

export const listAllUsersQuerySchema = z.object({
  role: z.nativeEnum(Role).optional(),
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  // name/phone/email substring match (case-insensitive) - see listAllUsers.
  search: z.string().trim().min(1).max(200).optional(),
  isActive: z.coerce.boolean().optional(),
  phoneVerified: z.coerce.boolean().optional(),
  // "Booking Activity" filter - true means "has a live CONFIRMED/CHECKED_IN booking right
  // now" (same definition as getUserStats' withActiveBookings), false means the opposite.
  hasActiveBooking: z.coerce.boolean().optional(),
  createdFrom: z.coerce.date().optional(),
  createdTo: z.coerce.date().optional(),
  sortBy: z.enum(['createdAt', 'totalBookings']).default('createdAt'),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
});

export type ListAllUsersQuery = z.infer<typeof listAllUsersQuerySchema>;

export const userStatsQuerySchema = z.object({
  role: z.nativeEnum(Role).optional(),
});

export type UserStatsQuery = z.infer<typeof userStatsQuerySchema>;

export const createUserNoteSchema = z.object({
  note: z.string().trim().min(1).max(2000),
});

export type CreateUserNoteInput = z.infer<typeof createUserNoteSchema>;

export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;

// Full desired set, not a delta - updateUserPermissions below does a full replace
// (mirrors setDefaultPermissions' delete-then-insert), so there's no separate
// add/remove shape to model here.
export const updateUserPermissionsSchema = z.object({
  permissions: z.array(z.nativeEnum(Permission)),
});

export type UpdateUserPermissionsInput = z.infer<typeof updateUserPermissionsSchema>;
