# Data Backup Strategy — Implementation Record

## What was built

`backend/scripts/backupDatabase.ts` (`npm run backup:db` from `backend/`) - a standalone script, not an API endpoint or a BullMQ job, since a database backup needs to keep working even if the API/queue tier is what's down.

1. Shells out to `pg_dump -Fc` (custom format - compressed, and restorable selectively or in parallel via `pg_restore`, unlike a plain SQL dump which can only be replayed straight through) against `DATABASE_URL`.
2. Strips Prisma's `?schema=X` connection-string extension before handing the URL to `pg_dump` (libpq/pg_dump don't understand it - `invalid URI query parameter: "schema"` - confirmed by actually running the script against local dev before calling this done) and passes the schema as `pg_dump -n` instead.
3. Uploads the dump to the existing object storage abstraction (`lib/storage`, `planobjectstorage.md`) under `db-backups/parkspot-<timestamp>.dump`, when `STORAGE_PROVIDER=cloud|s3`.
4. When `STORAGE_PROVIDER=local` (local dev's default - object bytes live *inside this same Postgres instance*, see `config/env.ts`), the script deliberately does **not** upload: a backup stored inside the database it's meant to protect against losing isn't a backup. It logs a warning and leaves the dump on local disk (temp dir) for inspection instead.

## Restore

```
pg_restore --clean --if-exists -d <target-database-url> parkspot-<timestamp>.dump
```

`--clean --if-exists` drops existing objects before recreating them, so a restore onto an already-provisioned database (matching schema, wrong data) doesn't collide with what's there. Restoring into a brand-new empty database, drop the two flags.

## Retention

Not implemented in the script - deleting old backups is a bucket lifecycle-policy concern (S3/GCS/Azure Blob all support prefix-scoped expiration rules natively), not application logic. Configure a lifecycle rule on the `db-backups/` prefix in whatever bucket `STORAGE_BUCKET`/`storageBucket` resolves to (see `config/env.ts` - defaults to `parkspot-uploads-${APP_ENV}`) rather than teaching this script to list and delete objects, which the `StorageProvider` interface doesn't even expose today (`putObject`/`getObject`/`deleteObject`/`getSignedUrl` only - no `listObjects`).

Suggested starting point: keep daily snapshots for 30 days, weekly for 90, monthly for a year - adjust to whatever the team's actual RPO/RTO and compliance requirements turn out to be; nothing here is load-bearing on a specific number.

## Scheduling — deliberately not done here

Nothing in this repo triggers `backup:db` on a timer. Actually scheduling it is a deploy-infrastructure decision, not an application-code one, and it depends entirely on where this ends up hosted:

- **Cron on a persistent host/VM**: a crontab entry running `npm run backup:db` in the deployed `backend/` directory, with `DATABASE_URL`/`STORAGE_*` env vars already in the environment.
- **Kubernetes**: a `CronJob` running the same command in the app's own image.
- **Managed Postgres (RDS, Cloud SQL, etc.)**: many managed providers do continuous/automated snapshotting *of the underlying disk* natively, which is a genuinely different (and often stronger) guarantee than a periodic `pg_dump` - if the target is a managed provider, enabling its native automated-backup feature is very likely the better primary strategy, with this script kept as a portable, provider-independent secondary/export path (e.g. for migrating providers, or a logical-only restore).

Whichever of these applies, `pg_dump` must be present on whatever runs the script - it's a system dependency, not an npm package (the exact client-tools version should match, or be newer than, the target Postgres server version). Locally on Windows, the PostgreSQL installer's client tools provide it; in a container, install the matching `postgresql-client` package alongside the app image, or run the script from a sidecar that already has it.

## Not done

- No automated restore-verification (periodically restoring a backup somewhere and checking it's actually valid/complete). This is the single most common way "we have backups" turns out to be false in an incident - worth a follow-up once there's a staging environment to restore into safely.
- No point-in-time recovery (PITR) via WAL archiving - `pg_dump` snapshots are periodic and lose everything since the last one. A managed Postgres provider's native PITR (see above) is the practical way to get this without hand-rolling WAL shipping.
- No secrets-safe handling of `DATABASE_URL` beyond what already exists (it's read from the environment the same way every other script in this repo reads it) - if the backup script runs somewhere with broader log visibility than the API process, double-check it isn't logged in full anywhere in that environment's tooling.
