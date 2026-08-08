-- Driver profile "My Vehicles" (model, color, verification status) - verification is
-- self-declared PENDING at creation; there's no admin review flow yet, so VERIFIED/
-- REJECTED are only reachable by a future admin endpoint or direct DB write.
CREATE TYPE "VehicleVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

ALTER TABLE "Vehicle"
  ADD COLUMN "model" TEXT,
  ADD COLUMN "color" TEXT,
  ADD COLUMN "verificationStatus" "VehicleVerificationStatus" NOT NULL DEFAULT 'PENDING';
