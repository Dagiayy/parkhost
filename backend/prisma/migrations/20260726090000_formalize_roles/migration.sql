-- Renames preserve every existing User row automatically (this changes the enum
-- member's name, not what's stored in the role column) - no UPDATE needed.
ALTER TYPE "Role" RENAME VALUE 'PROVIDER' TO 'COMPANY_ADMIN';
ALTER TYPE "Role" RENAME VALUE 'ATTENDANT' TO 'ONFIELD_ATTENDANT';

-- Admin Dashboard roles (CLAUDE.md §5) - stubbed now, unused until Phase 13. Placed with
-- AFTER so the enum's declared order matches schema.prisma exactly.
ALTER TYPE "Role" ADD VALUE 'OPS_ADMIN' AFTER 'SUPER_ADMIN';
ALTER TYPE "Role" ADD VALUE 'FINANCE_ADMIN' AFTER 'OPS_ADMIN';
ALTER TYPE "Role" ADD VALUE 'SUPPORT_AGENT' AFTER 'FINANCE_ADMIN';
ALTER TYPE "Role" ADD VALUE 'ONBOARDING_OFFICER' AFTER 'SUPPORT_AGENT';
ALTER TYPE "Role" ADD VALUE 'REPORTING_ONLY' AFTER 'ONBOARDING_OFFICER';

-- "company_admin owns one company" / "onfield_attendant belongs to exactly one company"
-- (and every other role never belongs to one) - enforced here, not just in the app code
-- paths that currently create these rows. Only references COMPANY_ADMIN/ONFIELD_ATTENDANT
-- (renamed values, not newly-added ones), so it's safe in the same transaction as the
-- ADD VALUE statements above.
ALTER TABLE "User" ADD CONSTRAINT "User_role_companyId_check" CHECK (
  (role IN ('COMPANY_ADMIN', 'ONFIELD_ATTENDANT') AND "companyId" IS NOT NULL)
  OR (role NOT IN ('COMPANY_ADMIN', 'ONFIELD_ATTENDANT') AND "companyId" IS NULL)
);
