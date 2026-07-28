// Centralized Redis key conventions - every namespace mirrors data whose source of
// truth lives elsewhere (Postgres row counts, in-flight request counts). Nothing in
// this file should ever be the only place a value is known.

export type CapacityPool = 'reservable' | 'walkin' | 'occupied';

export function capacityKey(facilityId: string, pool: CapacityPool): string {
  return `capacity:${facilityId}:${pool}`;
}

export function rateLimitKey(identifier: string, endpoint: string): string {
  return `ratelimit:${identifier}:${endpoint}`;
}

export function sessionKey(token: string): string {
  return `session:${token}`;
}
