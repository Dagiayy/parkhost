import { prisma } from '../prisma';
import { env } from '../../config/env';
import { PutObjectInput, StorageProvider, StoredObject } from './types';
import { signLocalObjectUrl } from './localSignedUrl';

// Dev/test-only backend - stores object bytes directly in Postgres so local development
// needs no external service. Never used in production (env.ts refuses to boot with
// STORAGE_PROVIDER=local when NODE_ENV=production): every object round-trips through the
// primary connection pool and has no CDN/edge caching.
export class LocalStorageProvider implements StorageProvider {
  async putObject({ key, body, contentType }: PutObjectInput): Promise<void> {
    // Buffer's ArrayBufferLike generic doesn't structurally match Prisma's Bytes input
    // type (Uint8Array<ArrayBuffer>) under current @types/node - copy into a plain
    // Uint8Array rather than fighting the generic with a cast.
    const data = new Uint8Array(body);
    await prisma.storedObject.upsert({
      where: { key },
      create: { key, data, contentType, size: body.length },
      update: { data, contentType, size: body.length },
    });
  }

  async getObject(key: string): Promise<StoredObject | null> {
    const row = await prisma.storedObject.findUnique({ where: { key } });
    if (!row) return null;
    return { body: Buffer.from(row.data), contentType: row.contentType };
  }

  async deleteObject(key: string): Promise<void> {
    await prisma.storedObject.deleteMany({ where: { key } });
  }

  async getSignedUrl(key: string, options?: { expiresInSeconds?: number }): Promise<string> {
    return signLocalObjectUrl(key, options?.expiresInSeconds ?? env.STORAGE_SIGNED_URL_TTL_SECONDS);
  }
}
