-- CreateEnum
CREATE TYPE "CompanyEntityType" AS ENUM ('COMPANY', 'INDIVIDUAL');

-- CreateEnum
CREATE TYPE "CompanyVerificationStatus" AS ENUM ('PENDING_REVIEW', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SettlementMethod" AS ENUM ('BANK_TRANSFER', 'MOBILE_MONEY');

-- CreateEnum
CREATE TYPE "SettlementCycle" AS ENUM ('DAILY', 'WEEKLY', 'BIWEEKLY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "CompanyDocumentType" AS ENUM ('TRADE_LICENSE', 'LEGAL_REPRESENTATIVE_ID', 'TAX_CLEARANCE', 'OPERATING_AGREEMENT');

-- AlterTable
ALTER TABLE "Company" ADD COLUMN "entityType" "CompanyEntityType" NOT NULL DEFAULT 'COMPANY',
ADD COLUMN "tradeLicenseNumber" TEXT,
ADD COLUMN "tinNumber" TEXT,
ADD COLUMN "dateOfEstablishment" DATE,
ADD COLUMN "logoUrl" TEXT,
ADD COLUMN "addressCity" TEXT,
ADD COLUMN "addressSubCity" TEXT,
ADD COLUMN "addressWoreda" TEXT,
ADD COLUMN "addressKebele" TEXT,
ADD COLUMN "addressStreet" TEXT,
ADD COLUMN "verificationStatus" "CompanyVerificationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
ADD COLUMN "verificationRejectionReason" TEXT,
ADD COLUMN "preferredSettlementMethod" "SettlementMethod",
ADD COLUMN "settlementCycle" "SettlementCycle";

-- CreateIndex
CREATE INDEX "Company_verificationStatus_idx" ON "Company"("verificationStatus");

-- CreateTable
CREATE TABLE "CompanyDocument" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "type" "CompanyDocumentType" NOT NULL,
    "key" TEXT NOT NULL,
    "expiresAt" DATE,
    "uploadedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CompanyDocument_companyId_idx" ON "CompanyDocument"("companyId");

-- AddForeignKey
ALTER TABLE "CompanyDocument" ADD CONSTRAINT "CompanyDocument_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
