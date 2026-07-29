/**
 * Phase 13 data backup strategy - produces a pg_dump custom-format snapshot of the
 * primary database and, when object storage is configured for real (STORAGE_PROVIDER
 * cloud/s3), uploads it there. Run manually (`npm run backup:db`) or from a scheduled
 * job outside this repo (cron/systemd timer/k8s CronJob - see planbackups.md for why
 * scheduling itself isn't done here).
 *
 * Requires the `pg_dump` client binary on PATH - not bundled, since the version must
 * match (or be newer than) the target Postgres server. See planbackups.md for how to
 * get one locally.
 */
import { execFile } from 'child_process';
import { promisify } from 'util';
import { mkdtemp, readFile, rm } from 'fs/promises';
import { tmpdir } from 'os';
import path from 'path';
import { env } from '../src/config/env';
import { getStorageProvider } from '../src/lib/storage';
import { logger } from '../src/lib/logger';

const execFileAsync = promisify(execFile);

function timestampForFilename(date: Date): string {
  return date.toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

/**
 * Prisma's DATABASE_URL uses `?schema=X` as a connection-string extension libpq/pg_dump
 * don't understand ("invalid URI query parameter: schema") - strip it and pass the
 * schema as pg_dump's own `-n` flag instead. Any other query params pass through
 * untouched (sslmode, etc.).
 */
function splitConnectionStringAndSchema(databaseUrl: string): { connectionString: string; schema: string | null } {
  const url = new URL(databaseUrl);
  const schema = url.searchParams.get('schema');
  url.searchParams.delete('schema');
  return { connectionString: url.toString(), schema };
}

async function dumpDatabase(outputPath: string): Promise<void> {
  const { connectionString, schema } = splitConnectionStringAndSchema(env.DATABASE_URL);
  // -Fc (custom format): compressed, and restorable selectively/in parallel via
  // pg_restore - a plain SQL dump can only ever be replayed straight through.
  const args = [connectionString, '-Fc', '-f', outputPath, ...(schema ? ['-n', schema] : [])];
  await execFileAsync('pg_dump', args, { maxBuffer: 1024 * 1024 * 1024 });
}

async function main(): Promise<void> {
  const startedAt = new Date();
  const tempDir = await mkdtemp(path.join(tmpdir(), 'parkspot-backup-'));
  const dumpPath = path.join(tempDir, `parkspot-${timestampForFilename(startedAt)}.dump`);

  try {
    logger.info({ dumpPath }, 'backup: running pg_dump');
    await dumpDatabase(dumpPath);

    const body = await readFile(dumpPath);
    logger.info({ bytes: body.length }, 'backup: pg_dump complete');

    if (env.STORAGE_PROVIDER === 'local') {
      // The 'local' storage provider stores bytes *inside this same Postgres instance*
      // (see config/env.ts) - uploading a DB backup there would make the backup depend
      // on the exact database it's meant to protect against losing. Not a real backup
      // destination; local/dev runs stop here with the dump left on disk for inspection.
      logger.warn(
        { dumpPath },
        'backup: STORAGE_PROVIDER=local - dump left on local disk only, NOT uploaded (local storage lives inside this Postgres instance, which defeats the point of a backup). Set STORAGE_PROVIDER=s3 for a real destination.',
      );
      return;
    }

    const key = `db-backups/parkspot-${timestampForFilename(startedAt)}.dump`;
    await getStorageProvider().putObject({ key, body, contentType: 'application/octet-stream' });
    logger.info({ key, bucket: env.storageBucket }, 'backup: uploaded to object storage');
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    logger.error({ err }, 'backup: failed');
    process.exit(1);
  });
