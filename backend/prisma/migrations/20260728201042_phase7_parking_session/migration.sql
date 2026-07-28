-- CreateEnum
CREATE TYPE "ParkingSessionStatus" AS ENUM ('ACTIVE', 'CLOSED');

-- CreateTable
CREATE TABLE "ParkingSession" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT,
    "facilityId" TEXT NOT NULL,
    "vehicleId" TEXT,
    "plateNumber" TEXT NOT NULL,
    "attendantId" TEXT NOT NULL,
    "entryTime" TIMESTAMPTZ(3) NOT NULL,
    "exitTime" TIMESTAMPTZ(3),
    "entryPhoto" TEXT,
    "damageNotes" TEXT,
    "status" "ParkingSessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ParkingSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ParkingSession_bookingId_key" ON "ParkingSession"("bookingId");

-- CreateIndex
CREATE INDEX "ParkingSession_facilityId_status_idx" ON "ParkingSession"("facilityId", "status");

-- CreateIndex
CREATE INDEX "ParkingSession_plateNumber_idx" ON "ParkingSession"("plateNumber");

-- CreateIndex
CREATE INDEX "ParkingSession_attendantId_idx" ON "ParkingSession"("attendantId");

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_facilityId_fkey" FOREIGN KEY ("facilityId") REFERENCES "Facility"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_attendantId_fkey" FOREIGN KEY ("attendantId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
