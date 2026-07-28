-- CLAUDE.md Rule #10: "every active parking session must be linked to a vehicle, an
-- employee, and a facility - no orphaned sessions." attendantId and facilityId are
-- already NOT NULL FKs (structurally enforced), and vehicleId is intentionally nullable
-- (a walk-in has no registered Vehicle row) - plateNumber is the actual "tied to a
-- vehicle" guarantee for that case, so it's the one column NOT NULL alone doesn't fully
-- protect (Postgres allows an empty string). Same DB-enforced-invariant pattern as
-- User_role_companyId_check / User_pin_role_check - not modeled declaratively in
-- schema.prisma (no cross-column @@check DSL in this Prisma version).
ALTER TABLE "ParkingSession" ADD CONSTRAINT "ParkingSession_plate_not_blank_check" CHECK (
  length(trim("plateNumber")) > 0
);
