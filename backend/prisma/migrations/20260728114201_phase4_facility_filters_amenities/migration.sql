-- AlterTable
ALTER TABLE "Facility" ADD COLUMN     "allowsOvernight" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "cancellationPolicy" TEXT,
ADD COLUMN     "hasCctv" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasSecurityGuard" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isAccessible" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isCovered" BOOLEAN NOT NULL DEFAULT false;
