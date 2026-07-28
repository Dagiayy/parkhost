import { createHmac, timingSafeEqual } from 'crypto';
import { env } from '../../config/env';

// HMAC-signed URLs for the local dev backend, so it exercises the same time-limited,
// tamper-proof access shape as a real S3 presigned URL instead of serving objects with
// no auth at all. Verified by storage.controller.ts against the same secret.
function sign(key: string, expiresAt: number): string {
  return createHmac('sha256', env.STORAGE_LOCAL_SIGNING_SECRET).update(`${key}:${expiresAt}`).digest('hex');
}

export function signLocalObjectUrl(key: string, expiresInSeconds: number): string {
  const expiresAt = Date.now() + expiresInSeconds * 1000;
  const signature = sign(key, expiresAt);
  return `/api/storage/local-objects/${encodeURIComponent(key)}?exp=${expiresAt}&sig=${signature}`;
}

export function verifyLocalObjectUrl(key: string, exp: string | undefined, sig: string | undefined): boolean {
  if (!exp || !sig) return false;
  const expiresAt = Number(exp);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;

  const expected = Buffer.from(sign(key, expiresAt));
  const provided = Buffer.from(sig);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}
