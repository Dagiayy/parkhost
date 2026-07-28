-- User.companyId -> Company.id must tolerate being set before the referenced Company row
-- exists, within the same transaction: creating a COMPANY_ADMIN's own company is a
-- circular bootstrap (Company.ownerId also requires the User to already exist), and the
-- previous migration's User_role_companyId_check means companyId can no longer be left
-- NULL-then-backfilled for that role (CHECK constraints are validated per-statement, not
-- deferrable, so a User row can never legally have role=COMPANY_ADMIN and companyId=NULL,
-- not even momentarily). Deferring this FK to COMMIT lets a transaction create the User
-- (with a pre-generated companyId already set) and the Company in either order, without
-- an intermediate invalid state. See auth.service.ts's signupProvider and prisma/seed.ts.
ALTER TABLE "User" DROP CONSTRAINT "User_companyId_fkey";
ALTER TABLE "User" ADD CONSTRAINT "User_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id")
  ON DELETE SET NULL ON UPDATE CASCADE
  DEFERRABLE INITIALLY DEFERRED;
