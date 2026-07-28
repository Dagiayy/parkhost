-- AlterTable
ALTER TABLE "User" ADD COLUMN "pinHash" TEXT;

-- Only ONFIELD_ATTENDANT may have a PIN - DB-enforced, same pattern as
-- User_role_companyId_check. A CHECK constraint, not modeled declaratively in
-- schema.prisma (no cross-column @@check DSL in this Prisma version).
ALTER TABLE "User" ADD CONSTRAINT "User_pin_role_check" CHECK (
  "pinHash" IS NULL OR role = 'ONFIELD_ATTENDANT'
);
