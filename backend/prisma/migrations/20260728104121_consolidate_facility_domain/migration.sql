/*
  Warnings:

  - You are about to drop the `ParkingSpot` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateExtension
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

-- CreateEnum
CREATE TYPE "FacilityStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "OperationalStatus" AS ENUM ('ACTIVE', 'FULL', 'CLOSED', 'MAINTENANCE');

-- DropForeignKey
ALTER TABLE "ParkingSpot" DROP CONSTRAINT "ParkingSpot_providerId_fkey";

-- DropForeignKey
ALTER TABLE "ParkingSpot" DROP CONSTRAINT "ParkingSpot_reviewedById_fkey";

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "commissionRate" DECIMAL(5,4) NOT NULL DEFAULT 0.10,
ADD COLUMN     "contractDocs" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "licenseDocs" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "settlementBankDetails" JSONB,
ADD COLUMN     "settlementMobileMoney" JSONB;

-- DropTable
DROP TABLE "ParkingSpot";

-- DropEnum
DROP TYPE "SpotStatus";

-- CreateTable
CREATE TABLE "Facility" (
    "id" TEXT NOT NULL,
    "companyId" TEXT,
    "providerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "landmarks" TEXT,
    "entranceLocations" JSONB,
    "entrancePhotos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "operatingHours" JSONB,
    "acceptedVehicleTypes" TEXT[] DEFAULT ARRAY['SMALL_CAR', 'SEDAN', 'SUV']::TEXT[],
    "securityInfo" JSONB,
    "rules" TEXT,
    "totalCapacity" INTEGER NOT NULL,
    "reservableCapacity" INTEGER NOT NULL,
    "walkinCapacity" INTEGER NOT NULL,
    "reservableOccupied" INTEGER NOT NULL DEFAULT 0,
    "walkinOccupied" INTEGER NOT NULL DEFAULT 0,
    "pricePerHour" DECIMAL(10,2) NOT NULL,
    "status" "FacilityStatus" NOT NULL DEFAULT 'PENDING',
    "operationalStatus" "OperationalStatus" NOT NULL DEFAULT 'ACTIVE',
    "rejectionReason" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Facility_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Facility_companyId_idx" ON "Facility"("companyId");

-- CreateIndex
CREATE INDEX "Facility_providerId_idx" ON "Facility"("providerId");

-- CreateIndex
CREATE INDEX "Facility_status_idx" ON "Facility"("status");

-- CreateIndex
CREATE INDEX "Facility_city_idx" ON "Facility"("city");

-- AddForeignKey
ALTER TABLE "Facility" ADD CONSTRAINT "Facility_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Facility" ADD CONSTRAINT "Facility_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Facility" ADD CONSTRAINT "Facility_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
