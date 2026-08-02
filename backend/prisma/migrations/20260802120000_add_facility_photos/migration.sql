-- Descriptive "what does this spot look like" photos, distinct from entrancePhotos
-- (which show how to get in). See Facility.photos comment in schema.prisma.
ALTER TABLE "Facility" ADD COLUMN "photos" TEXT[] NOT NULL DEFAULT '{}';
