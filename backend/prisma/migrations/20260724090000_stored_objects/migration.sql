-- Local dev/test object-storage backend: stores object bytes directly in Postgres.
-- Only ever written to when STORAGE_PROVIDER=local (never in production - see the
-- startup guard in src/config/env.ts).
CREATE TABLE "StoredObject" (
    "key" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredObject_pkey" PRIMARY KEY ("key")
);
