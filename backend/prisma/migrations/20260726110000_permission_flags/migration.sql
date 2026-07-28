-- CreateEnum
CREATE TYPE "Permission" AS ENUM (
  'CAN_VIEW_FINANCIAL_REPORTS',
  'CAN_APPROVE_OPERATORS',
  'CAN_CHANGE_PRICES',
  'CAN_PROCESS_REFUNDS',
  'CAN_SUSPEND_ACCOUNTS',
  'CAN_EXPORT_DATA',
  'CAN_MANAGE_STAFF',
  'CAN_EDIT_FACILITY'
);

-- CreateTable
CREATE TABLE "UserPermission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "permission" "Permission" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserPermission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserPermission_userId_permission_key" ON "UserPermission"("userId", "permission");

-- CreateIndex
CREATE INDEX "UserPermission_userId_idx" ON "UserPermission"("userId");

-- AddForeignKey
ALTER TABLE "UserPermission" ADD CONSTRAINT "UserPermission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: existing users (dev/test data created before this migration) get the same
-- role-based defaults new users get from here on (lib/permissions.ts's
-- ROLE_DEFAULT_PERMISSIONS) - explicit rows, not derived from role at check time. Every
-- other role (including the five stubbed Admin Dashboard roles - "even if only
-- super_admin has all of them right now") gets none.
INSERT INTO "UserPermission" ("id", "userId", "permission", "createdAt")
SELECT gen_random_uuid(), "User".id, perm, CURRENT_TIMESTAMP
FROM "User", unnest(ARRAY[
  'CAN_VIEW_FINANCIAL_REPORTS', 'CAN_APPROVE_OPERATORS', 'CAN_CHANGE_PRICES',
  'CAN_PROCESS_REFUNDS', 'CAN_SUSPEND_ACCOUNTS', 'CAN_EXPORT_DATA',
  'CAN_MANAGE_STAFF', 'CAN_EDIT_FACILITY'
]::"Permission"[]) AS perm
WHERE "User".role = 'SUPER_ADMIN';

INSERT INTO "UserPermission" ("id", "userId", "permission", "createdAt")
SELECT gen_random_uuid(), "User".id, perm, CURRENT_TIMESTAMP
FROM "User", unnest(ARRAY['CAN_MANAGE_STAFF', 'CAN_EDIT_FACILITY']::"Permission"[]) AS perm
WHERE "User".role = 'COMPANY_ADMIN';
