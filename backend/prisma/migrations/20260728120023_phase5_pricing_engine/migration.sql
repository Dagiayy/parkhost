-- CreateTable
CREATE TABLE "FacilityPricing" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "hourlyRate" DECIMAL(10,2) NOT NULL,
    "dailyRate" DECIMAL(10,2),
    "overnightRate" DECIMAL(10,2),
    "minBookingMinutes" INTEGER NOT NULL DEFAULT 30,
    "maxBookingMinutes" INTEGER NOT NULL DEFAULT 10080,
    "cancellationFee" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "overstayChargePerHour" DECIMAL(10,2) NOT NULL,
    "platformCommissionRate" DECIMAL(5,4) NOT NULL DEFAULT 0.10,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FacilityPricing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FacilityPricing_facilityId_key" ON "FacilityPricing"("facilityId");

-- AddForeignKey
ALTER TABLE "FacilityPricing" ADD CONSTRAINT "FacilityPricing_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE CASCADE ON UPDATE CASCADE;
