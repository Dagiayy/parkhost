-- Rename existing columns to match the formalized shape - preserves every existing row.
ALTER TABLE "AuditLog" DROP CONSTRAINT "AuditLog_userId_fkey";
ALTER TABLE "AuditLog" RENAME COLUMN "userId" TO "actorId";
ALTER TABLE "AuditLog" RENAME COLUMN "ip" TO "ipAddress";
ALTER INDEX "AuditLog_userId_idx" RENAME TO "AuditLog_actorId_idx";

-- New columns for the redesigned shape (actor_role, entity_type, entity_id, before_state,
-- after_state, company_id, device_id) - all nullable, all NULL on existing rows (nothing
-- to backfill: entity/state context was never captured before this migration).
ALTER TABLE "AuditLog"
  ADD COLUMN "actorRole" "Role",
  ADD COLUMN "entityType" TEXT,
  ADD COLUMN "entityId" TEXT,
  ADD COLUMN "beforeState" JSONB,
  ADD COLUMN "afterState" JSONB,
  ADD COLUMN "companyId" TEXT,
  ADD COLUMN "deviceId" TEXT;

ALTER TABLE "AuditLog" ALTER COLUMN "success" SET DEFAULT true;

-- CreateIndex
CREATE INDEX "AuditLog_companyId_idx" ON "AuditLog"("companyId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
