-- AlterTable
ALTER TABLE "ParkingSession" ADD COLUMN     "deviceId" TEXT,
ADD COLUMN     "syncedAt" TIMESTAMPTZ(3);

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "deviceId" TEXT,
ADD COLUMN     "syncedAt" TIMESTAMPTZ(3);
