-- Profile photo support (driver app profile edit) - stores a storage key, same
-- convention as Company.logoUrl, resolved to a signed URL at read time.
ALTER TABLE "User" ADD COLUMN "avatarUrl" TEXT;
