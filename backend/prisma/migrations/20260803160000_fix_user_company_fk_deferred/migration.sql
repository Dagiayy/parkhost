-- The FK migration 20260726091500_defer_user_company_fk is recorded as applied in this
-- database's migration history, but the live constraint never actually became deferrable
-- (verified via pg_constraint: condeferrable was false) - re-running the same ALTER here
-- for real. Without this, every atomic Company+COMPANY_ADMIN creation (signupProvider,
-- companies.service.ts::createCompanyByAdmin) fails with a foreign key violation on
-- tx.user.create(), since the Company row the pre-generated companyId points to doesn't
-- exist yet at that point in the transaction (see the deferred-FK comment in both call sites).
ALTER TABLE "User" DROP CONSTRAINT "User_companyId_fkey";
ALTER TABLE "User" ADD CONSTRAINT "User_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id")
  ON DELETE SET NULL ON UPDATE CASCADE
  DEFERRABLE INITIALLY DEFERRED;
