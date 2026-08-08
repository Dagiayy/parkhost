import crypto from 'crypto';
import { redis } from './redis';
import { sessionKey } from './cacheKeys';

// Read-through cache in front of Postgres for the /auth/me lookup - Postgres remains
// the source of truth, this only saves a query on repeat calls within the TTL. A short
// TTL bounds how stale a cached profile (role/company/deactivation) can get; it never
// substitutes for requireAuth's JWT check, which stays authoritative for every request.
const TTL_SECONDS = 60;

export interface CachedSession {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  companyId: string | null;
  createdAt: string;
  permissions: string[];
  avatarUrl?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function getCachedSession(accessToken: string): Promise<CachedSession | null> {
  const raw = await redis.get(sessionKey(hashToken(accessToken)));
  return raw ? (JSON.parse(raw) as CachedSession) : null;
}

export async function setCachedSession(accessToken: string, session: CachedSession): Promise<void> {
  await redis.set(sessionKey(hashToken(accessToken)), JSON.stringify(session), 'EX', TTL_SECONDS);
}

// A self-service profile edit changes what /auth/me should return for the *current*
// access token immediately, not up to TTL_SECONDS later - drop the cached copy so the
// next /me read falls through to Postgres.
export async function invalidateCachedSession(accessToken: string): Promise<void> {
  await redis.del(sessionKey(hashToken(accessToken)));
}
