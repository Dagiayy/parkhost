import { Role } from '@prisma/client';

// Grouped role constants built on the formalized taxonomy (CLAUDE.md §5, schema.prisma's
// Role enum). Nothing uses ADMIN_DASHBOARD_ROLES yet - the roles it lists are stubbed
// until Phase 13 - but it exists now so that work starts with `requireRole(...ADMIN_DASHBOARD_ROLES)`
// instead of a fresh ad-hoc list.
export const ADMIN_DASHBOARD_ROLES: readonly Role[] = [
  Role.SUPER_ADMIN,
  Role.OPS_ADMIN,
  Role.FINANCE_ADMIN,
  Role.SUPPORT_AGENT,
  Role.ONBOARDING_OFFICER,
  Role.REPORTING_ONLY,
];

// Roles that must belong to exactly one Company - mirrors the DB-level
// User_role_companyId_check constraint (see schema.prisma / the formalize_roles
// migration). Used by users.service.ts to give a clean 400 instead of a raw
// constraint-violation error when an admin tries to set an inconsistent role/company pair.
export const COMPANY_SCOPED_ROLES: readonly Role[] = [Role.COMPANY_ADMIN, Role.ONFIELD_ATTENDANT];

export function isCompanyScopedRole(role: Role): boolean {
  return COMPANY_SCOPED_ROLES.includes(role);
}
