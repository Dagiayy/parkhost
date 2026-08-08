import { Permission, Prisma, PrismaClient, Role } from '@prisma/client';
import { invalidateUserPermissionsCache } from '../middleware/permission';

// Defaults applied only at user-creation time (signup, attendant creation, seeding) -
// never consulted at authorization time. This is the one place role implies permissions;
// middleware/permission.ts's requirePermission() only ever reads the stored rows.
//
// Phase 13: the five Admin Dashboard roles below get real defaults, mapped from each
// role's literal job per CLAUDE.md's MVP bullet list ("user management; operator
// approval; facility management; booking management; basic payment/refund management;
// commission and settlement reports; complaint management; basic reporting"). None of
// these are exhaustive - a SUPER_ADMIN can always grant more via
// PATCH /admin/users/:id/permissions - they're the sensible starting point for what each
// role needs to do its actual job without falling back to a role-name check anywhere.
export const ROLE_DEFAULT_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: Object.values(Permission),
  // Operations Administrator: day-to-day platform operations - approving new operators,
  // editing/suspending facilities, and account suspension for abuse/fraud. Deliberately
  // no CAN_CHANGE_PRICES/CAN_PROCESS_REFUNDS (Finance's lane) or CAN_MANAGE_STAFF (that's
  // a COMPANY_ADMIN's own attendants, not a platform concern).
  OPS_ADMIN: [Permission.CAN_APPROVE_OPERATORS, Permission.CAN_EDIT_FACILITY, Permission.CAN_SUSPEND_ACCOUNTS, Permission.CAN_VIEW_FINANCIAL_REPORTS],
  // Finance Administrator: everything money-related - refund approval, pricing changes
  // (Rule #4's admin-approval side), financial reporting and bulk export.
  FINANCE_ADMIN: [Permission.CAN_VIEW_FINANCIAL_REPORTS, Permission.CAN_PROCESS_REFUNDS, Permission.CAN_CHANGE_PRICES, Permission.CAN_EXPORT_DATA],
  // Customer Support Agent: complaint/incident resolution - refunds are their primary
  // resolution tool, account suspension is the escalation path for abusive users. No
  // financial reporting - their scope is per-ticket, not platform revenue visibility.
  SUPPORT_AGENT: [Permission.CAN_PROCESS_REFUNDS, Permission.CAN_SUSPEND_ACCOUNTS],
  // Parking Onboarding Officer: exactly one job - approving new operators onto the platform.
  ONBOARDING_OFFICER: [Permission.CAN_APPROVE_OPERATORS],
  // Reporting-only User: view, never export or act - "only" is the point.
  REPORTING_ONLY: [Permission.CAN_VIEW_FINANCIAL_REPORTS],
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
  await invalidateUserPermissionsCache(userId);
}
