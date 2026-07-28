import { Permission, Prisma, PrismaClient, Role } from '@prisma/client';

// Defaults applied only at user-creation time (signup, attendant creation, seeding) -
// never consulted at authorization time. This is the one place role implies permissions;
// middleware/permission.ts's requirePermission() only ever reads the stored rows.
//
// "Even if only super_admin has all of them right now" - every role below other than
// SUPER_ADMIN/COMPANY_ADMIN gets none, including the five stubbed Admin Dashboard roles.
// Give them real defaults when Phase 13 actually defines what each one should have -
// don't guess now.
export const ROLE_DEFAULT_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: Object.values(Permission),
  OPS_ADMIN: [],
  FINANCE_ADMIN: [],
  SUPPORT_AGENT: [],
  ONBOARDING_OFFICER: [],
  REPORTING_ONLY: [],
  // Can only *request* a price change (CLAUDE.md Rule #4) - CAN_CHANGE_PRICES stays
  // false. Both grants below are implicitly scoped to their own company: nothing in this
  // table is company-scoped itself, but every place that checks these permissions also
  // only ever acts on the caller's own companyId (see parkingSpot.service.ts,
  // users.service.ts) - there's no cross-company action to accidentally permit.
  COMPANY_ADMIN: [Permission.CAN_MANAGE_STAFF, Permission.CAN_EDIT_FACILITY],
  DRIVER: [],
  ONFIELD_ATTENDANT: [],
};

type PermissionClient = PrismaClient | Prisma.TransactionClient;

/**
 * Replaces a user's stored permissions with their role's defaults. Full replace (delete
 * then insert), not merge - correct for a brand-new user (nothing to delete) and for
 * prisma/seed.ts re-runs (keeps dev data in sync if a role's defaults ever change).
 */
export async function setDefaultPermissions(client: PermissionClient, userId: string, role: Role): Promise<void> {
  const permissions = ROLE_DEFAULT_PERMISSIONS[role];
  await client.userPermission.deleteMany({ where: { userId } });
  if (permissions.length > 0) {
    await client.userPermission.createMany({
      data: permissions.map((permission) => ({ userId, permission })),
    });
  }
}
