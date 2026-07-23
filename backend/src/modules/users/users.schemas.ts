import { z } from 'zod';
import { Role } from '@prisma/client';

export const createAttendantSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(200),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(1).max(30).optional(),
});

export type CreateAttendantInput = z.infer<typeof createAttendantSchema>;

export const listAllUsersQuerySchema = z.object({
  role: z.nativeEnum(Role).optional(),
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type ListAllUsersQuery = z.infer<typeof listAllUsersQuerySchema>;

export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
