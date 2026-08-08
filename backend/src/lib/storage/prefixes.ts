import { randomUUID } from 'crypto';

// Separate prefixes (not separate buckets) so lifecycle/retention policies can differ
// per category later while all five share one StorageProvider and one bucket today -
// S3 lifecycle rules scope by prefix just as well as by bucket.
export type UploadPrefix =
  | 'entrance-photos'
  | 'facility-photos'
  | 'vehicle-photos'
  | 'incident-photos'
  | 'receipts'
  | 'license-docs'
  | 'company-logos'
  | 'avatars';

// None of the six have a product reason to be publicly readable today, so all default
// to signed-URL-only - license-docs is the one CLAUDE.md calls out explicitly as
// non-negotiable, the rest just inherit the same default. company-logos is the deliberate
// exception: a logo exists specifically to be shown on receipts/branding, so it's the one
// prefix NOT in this set.
export const SIGNED_URL_ONLY_PREFIXES: ReadonlySet<UploadPrefix> = new Set<UploadPrefix>([
  'entrance-photos',
  'facility-photos',
  'vehicle-photos',
  'incident-photos',
  'receipts',
  'license-docs',
  'avatars',
]);

function safeIdSegment(value: string): string {
  if (!/^[a-zA-Z0-9_-]+$/.test(value)) {
    throw new Error(`Invalid storage key id segment: ${value}`);
  }
  return value;
}

function safeFilename(filename: string): string {
  const cleaned = filename.replace(/[^a-zA-Z0-9_.-]/g, '_');
  return cleaned.slice(-200) || 'file';
}

export function buildObjectKey(prefix: UploadPrefix, ownerId: string, filename: string): string {
  return `${prefix}/${safeIdSegment(ownerId)}/${randomUUID()}-${safeFilename(filename)}`;
}

// Ready for use once a Facility entrance-photo upload endpoint exists (Facility currently
// takes entrancePhotos as client-supplied URLs - see facilities.schemas.ts).
export const entrancePhotoKey = (facilityId: string, filename: string) =>
  buildObjectKey('entrance-photos', facilityId, filename);

// Descriptive "what does this spot look like" photos, distinct from entrancePhotos (how
// to get in) - shown to drivers so they can visually confirm they've found the right place.
export const facilityPhotoKey = (facilityId: string, filename: string) =>
  buildObjectKey('facility-photos', facilityId, filename);

// Ready for use once a ParkingSession model exists (see planobjectstorage.md).
export const vehiclePhotoKey = (sessionId: string, filename: string) =>
  buildObjectKey('vehicle-photos', sessionId, filename);

// Ready for use once an Incident model exists (see planobjectstorage.md).
export const incidentPhotoKey = (incidentId: string, filename: string) =>
  buildObjectKey('incident-photos', incidentId, filename);

// Ready for use once a Payment model exists (see planobjectstorage.md).
export const receiptKey = (paymentId: string, filename: string) =>
  buildObjectKey('receipts', paymentId, filename);

export const licenseDocKey = (companyId: string, filename: string) =>
  buildObjectKey('license-docs', companyId, filename);

export const companyLogoKey = (companyId: string, filename: string) =>
  buildObjectKey('company-logos', companyId, filename);

// Driver/staff self-service profile photo - same "no product reason to be public" default
// as everything except company-logos, keyed by the account's own userId.
export const avatarKey = (userId: string, filename: string) => buildObjectKey('avatars', userId, filename);
