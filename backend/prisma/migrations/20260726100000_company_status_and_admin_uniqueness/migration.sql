-- CreateEnum
CREATE TYPE "CompanyStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED');

-- AlterTable
-- Existing companies (dev/test data only at this point) default to PENDING same as new
-- ones - nothing currently enforces status, so this is a safe, conservative default
-- rather than retroactively declaring old data "approved."
ALTER TABLE "Company" ADD COLUMN "status" "CompanyStatus" NOT NULL DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "Company_status_idx" ON "Company"("status");

-- Partial unique index, not modeled in schema.prisma (no filtered @@unique DSL in this
-- Prisma version): at most one COMPANY_ADMIN per companyId. Company.ownerId being
-- @unique already implies this for the owning admin specifically; this closes the gap
-- for any future path that might set role=COMPANY_ADMIN + companyId without also being
-- that company's owner.
CREATE UNIQUE INDEX "User_one_company_admin_per_company" ON "User" ("companyId")
  WHERE role = 'COMPANY_ADMIN';
