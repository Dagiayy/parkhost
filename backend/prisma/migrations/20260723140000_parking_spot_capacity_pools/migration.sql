-- AlterTable
ALTER TABLE "ParkingSpot"
  ADD COLUMN "reservableCapacity" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "walkInCapacity" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "reservedOccupied" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "walkInOccupied" INTEGER NOT NULL DEFAULT 0;

-- Backfill existing spots: all pre-existing capacity was implicitly reservable
-- (walk-in pools didn't exist as a concept before this migration).
UPDATE "ParkingSpot" SET "reservableCapacity" = "totalSlots" WHERE "reservableCapacity" = 0;
