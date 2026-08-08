-- Driver Settings -> Notification Preferences: one row per user, lazily created, every
-- category defaults to true so existing accounts see no behavior change until they
-- explicitly opt out of something.
CREATE TABLE "NotificationPreference" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "reservationConfirmations" BOOLEAN NOT NULL DEFAULT true,
  "reservationReminders" BOOLEAN NOT NULL DEFAULT true,
  "reservationChanges" BOOLEAN NOT NULL DEFAULT true,
  "paymentConfirmations" BOOLEAN NOT NULL DEFAULT true,
  "parkingVehicleAlerts" BOOLEAN NOT NULL DEFAULT true,
  "promotionsOffers" BOOLEAN NOT NULL DEFAULT true,
  "systemAnnouncements" BOOLEAN NOT NULL DEFAULT true,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
