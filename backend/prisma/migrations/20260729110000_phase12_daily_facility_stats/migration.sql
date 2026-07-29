-- CreateTable
CREATE TABLE "DailyFacilityStats" (
    "id" TEXT NOT NULL,
    "facilityId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "bookingsCreated" INTEGER NOT NULL DEFAULT 0,
    "bookingsConfirmed" INTEGER NOT NULL DEFAULT 0,
    "bookingsCancelled" INTEGER NOT NULL DEFAULT 0,
    "bookingsNoShow" INTEGER NOT NULL DEFAULT 0,
    "bookingsCompleted" INTEGER NOT NULL DEFAULT 0,
    "walkIns" INTEGER NOT NULL DEFAULT 0,
    "revenueGross" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "revenueCash" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "revenueDigital" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "refundsAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "refundsCount" INTEGER NOT NULL DEFAULT 0,
    "occupancyMinutes" INTEGER NOT NULL DEFAULT 0,
    "totalCapacitySnapshot" INTEGER NOT NULL DEFAULT 0,
    "incidentsCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DailyFacilityStats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DailyFacilityStats_date_idx" ON "DailyFacilityStats"("date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyFacilityStats_facilityId_date_key" ON "DailyFacilityStats"("facilityId", "date");

-- AddForeignKey
ALTER TABLE "DailyFacilityStats" ADD CONSTRAINT "DailyFacilityStats_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE CASCADE ON UPDATE CASCADE;
