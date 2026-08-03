import { Request } from 'express';
import { FacilityStatus, OperationalStatus, Permission, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { hasPermission } from '../../middleware/permission';
import { assertCompanyActive } from '../companies/companies.service';
import * as capacityService from '../capacity/capacity.service';
import { NotificationService } from '../notifications/notifications.service';
import { ADMIN_DASHBOARD_ROLES } from '../../lib/roles';
import { getStorageProvider, entrancePhotoKey, facilityPhotoKey } from '../../lib/storage';
import { SearchFacilitiesQuery } from './facilities.schemas';

export interface CreateFacilityDto {
  companyId?: string;
  name: string;
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  landmarks?: string;
  entranceLocations?: Record<string, unknown>;
  entrancePhotos?: string[];
  photos?: string[];
  operatingHours?: Record<string, unknown>;
  acceptedVehicleTypes?: string[];
  securityInfo?: Record<string, unknown>;
  rules?: string;
  cancellationPolicy?: string;
  supportContact?: string;
  videoEntranceUrl?: string;
  isCovered?: boolean;
  hasSecurityGuard?: boolean;
  hasCctv?: boolean;
  allowsOvernight?: boolean;
  isAccessible?: boolean;
  operationalStatus?: OperationalStatus;
  gracePeriodMinutes?: number;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  pricePerHour: number;
}

const facilityInclude = {
  company: { select: { id: true, name: true, status: true } },
  provider: { select: { id: true, name: true, email: true, phone: true } },
} as const;

export async function createFacility(actor: { id: string; role: Role }, data: CreateFacilityDto, req: Request) {
  if (data.reservableCapacity + data.walkinCapacity !== data.totalCapacity) {
    throw new AppError('reservableCapacity + walkinCapacity must equal totalCapacity', 400);
  }

  // A SUPER_ADMIN may assign a facility straight to any company; anyone else always
  // registers a facility under their own company.
  let companyId = data.companyId;
  if (!companyId || actor.role !== Role.SUPER_ADMIN) {
    const user = await prisma.user.findUnique({ where: { id: actor.id }, select: { companyId: true } });
    if (!user?.companyId) {
      throw new AppError('Your account has no company on record', 409);
    }
    companyId = user.companyId;
  }
  if (!companyId) {
    throw new AppError('A companyId is required to create a facility', 400);
  }

  await assertCompanyActive(companyId);

  const facility = await prisma.facility.create({
    data: {
      providerId: actor.id,
      companyId,
      name: data.name,
      description: data.description,
      address: data.address,
      city: data.city,
      latitude: data.latitude,
      longitude: data.longitude,
      landmarks: data.landmarks,
      entranceLocations: (data.entranceLocations as Prisma.InputJsonValue) ?? undefined,
      entrancePhotos: data.entrancePhotos ?? [],
      photos: data.photos ?? [],
      operatingHours: (data.operatingHours as Prisma.InputJsonValue) ?? undefined,
      acceptedVehicleTypes: data.acceptedVehicleTypes ?? ['SMALL_CAR', 'SEDAN', 'SUV'],
      securityInfo: (data.securityInfo as Prisma.InputJsonValue) ?? undefined,
      rules: data.rules,
      cancellationPolicy: data.cancellationPolicy,
      isCovered: data.isCovered ?? false,
      hasSecurityGuard: data.hasSecurityGuard ?? false,
      hasCctv: data.hasCctv ?? false,
      allowsOvernight: data.allowsOvernight ?? false,
      isAccessible: data.isAccessible ?? false,
      gracePeriodMinutes: data.gracePeriodMinutes ?? 30,
      totalCapacity: data.totalCapacity,
      reservableCapacity: data.reservableCapacity,
      walkinCapacity: data.walkinCapacity,
      reservableOccupied: 0,
      walkinOccupied: 0,
      pricePerHour: data.pricePerHour,
      status: FacilityStatus.PENDING,
      operationalStatus: data.operationalStatus ?? OperationalStatus.ACTIVE,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'facility.create',
    entityType: 'Facility',
    entityId: facility.id,
    companyId,
    afterState: { name: facility.name, status: facility.status, totalCapacity: facility.totalCapacity },
    req,
  });

  return facility;
}

export async function listFacilities(
  user?: { id: string; role: Role; companyId?: string | null },
  filters?: { status?: FacilityStatus; city?: string },
) {
  if (!user || user.role === Role.DRIVER) {
    return prisma.facility.findMany({
      where: {
        status: FacilityStatus.APPROVED,
        operationalStatus: OperationalStatus.ACTIVE,
        city: filters?.city ? { contains: filters.city, mode: 'insensitive' } : undefined,
      },
      include: { company: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  if (user.role === Role.SUPER_ADMIN) {
    return prisma.facility.findMany({
      where: {
        status: filters?.status ?? undefined,
        city: filters?.city ? { contains: filters.city, mode: 'insensitive' } : undefined,
      },
      include: {
        company: { select: { id: true, name: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // COMPANY_ADMIN / ONFIELD_ATTENDANT: facilities they created, or that belong to their company
  return prisma.facility.findMany({
    where: {
      OR: [{ providerId: user.id }, user.companyId ? { companyId: user.companyId } : {}],
    },
    include: { company: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

interface SearchFacilityRow {
  id: string;
  name: string;
  address: string;
  city: string;
  landmarks: string | null;
  latitude: number;
  longitude: number;
  operatingHours: Prisma.JsonValue | null;
  pricePerHour: number;
  reservableCapacity: number;
  reservableOccupied: number;
  isCovered: boolean;
  hasSecurityGuard: boolean;
  hasCctv: boolean;
  allowsOvernight: boolean;
  isAccessible: boolean;
  companyId: string | null;
  companyName: string | null;
  distanceKm: number | null;
}

const WEEKDAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;
const ADDIS_ABABA_UTC_OFFSET_MS = 3 * 60 * 60 * 1000; // Africa/Addis_Ababa is a fixed UTC+3, no DST

/**
 * "Open now" evaluated against the operatingHoursSchema convention (facilities.schemas.ts):
 * a day key holding '24h', 'closed', or {open,close} in HH:mm. Computed here in JS (wall-
 * clock day/time in Addis Ababa) rather than via Postgres's own timezone database, so the
 * query only ever needs two bound string parameters instead of repeating `now() AT TIME
 * ZONE ...` several times per row.
 */
function buildOpenNowCondition(): Prisma.Sql {
  const nowAddis = new Date(Date.now() + ADDIS_ABABA_UTC_OFFSET_MS);
  const localDay = WEEKDAY_NAMES[nowAddis.getUTCDay()];
  const localTime = `${String(nowAddis.getUTCHours()).padStart(2, '0')}:${String(nowAddis.getUTCMinutes()).padStart(2, '0')}`;

  return Prisma.sql`(
    (f."operatingHours" -> ${localDay}) IS NOT NULL
    AND (f."operatingHours" -> ${localDay}) != '"closed"'::jsonb
    AND (
      (f."operatingHours" -> ${localDay}) = '"24h"'::jsonb
      OR (
        (f."operatingHours" -> ${localDay}) ->> 'open' IS NOT NULL
        AND (f."operatingHours" -> ${localDay}) ->> 'close' IS NOT NULL
        AND (
          CASE
            WHEN ((f."operatingHours" -> ${localDay}) ->> 'close')::time > ((f."operatingHours" -> ${localDay}) ->> 'open')::time
              THEN ${localTime}::time BETWEEN ((f."operatingHours" -> ${localDay}) ->> 'open')::time
                                            AND ((f."operatingHours" -> ${localDay}) ->> 'close')::time
            -- close <= open means the window spans midnight (e.g. open 20:00, close 02:00)
            ELSE ${localTime}::time >= ((f."operatingHours" -> ${localDay}) ->> 'open')::time
              OR ${localTime}::time <= ((f."operatingHours" -> ${localDay}) ->> 'close')::time
          END
        )
      )
    )
  )`;
}

/**
 * Phase 4 driver-facing discovery: search by radius (PostGIS ST_DWithin/ST_Distance on
 * the fly over the plain lat/lng floats already on Facility - no persisted geography
 * column needed), free-text landmark/neighborhood match (pg_trgm, installed specifically
 * for this - see migration 20260723130000_extensions_and_timestamptz), or plain city.
 * Every result is scoped to APPROVED + ACTIVE facilities only, same as listFacilities'
 * driver branch - a pending/suspended facility must never surface in search.
 *
 * The response deliberately exposes only the reservable pool's availability (CLAUDE.md
 * Rule #2: walk-in inventory is a separate pool and must never be presented as
 * reservable/bookable capacity) - walkinCapacity/walkinOccupied never leave this
 * function.
 */
export async function searchFacilities(params: SearchFacilitiesQuery) {
  const hasLocation = params.lat !== undefined && params.lng !== undefined;

  const conditions: Prisma.Sql[] = [
    Prisma.sql`f."status" = 'APPROVED'::"FacilityStatus"`,
    Prisma.sql`f."operationalStatus" = 'ACTIVE'::"OperationalStatus"`,
  ];

  if (params.city) {
    conditions.push(Prisma.sql`f."city" ILIKE '%' || ${params.city} || '%'`);
  }

  if (params.q) {
    // Substring ILIKE for exact partial matches, pg_trgm `%` similarity (GUC default
    // threshold 0.3) for typo/word-order tolerance across address, landmarks, and city -
    // CLAUDE.md §7: "Landmark-based addressing ... GPS alone is often insufficient in
    // Addis Ababa," so landmarks must be a first-class match target, not an afterthought.
    // Both postgis and pg_trgm were installed `WITH SCHEMA public` (migration
    // 20260723130000), while this connection's search_path is just `auth` (the DATABASE_URL
    // schema param) - every extension function/operator below must be public-qualified or
    // Postgres can't resolve it (see the 42883 "does not exist" failure this comment
    // replaced). OPERATOR(public.%) is the qualified-operator syntax; plain `public.%`
    // would parse as a different, invalid expression.
    conditions.push(Prisma.sql`(
      f."address" ILIKE '%' || ${params.q} || '%'
      OR f."landmarks" ILIKE '%' || ${params.q} || '%'
      OR f."city" ILIKE '%' || ${params.q} || '%'
      OR f."address" OPERATOR(public.%) ${params.q}
      OR f."landmarks" OPERATOR(public.%) ${params.q}
      OR f."city" OPERATOR(public.%) ${params.q}
    )`);
  }

  if (hasLocation) {
    conditions.push(Prisma.sql`
      public.ST_DWithin(
        public.geography(public.ST_MakePoint(f."longitude", f."latitude")),
        public.geography(public.ST_MakePoint(${params.lng}, ${params.lat})),
        ${params.radiusKm * 1000}
      )
    `);
  }

  if (params.minPrice !== undefined) {
    conditions.push(Prisma.sql`f."pricePerHour" >= ${params.minPrice}`);
  }
  if (params.maxPrice !== undefined) {
    conditions.push(Prisma.sql`f."pricePerHour" <= ${params.maxPrice}`);
  }
  if (params.availableOnly) {
    conditions.push(Prisma.sql`(f."reservableCapacity" - f."reservableOccupied") > 0`);
  }
  if (params.vehicleType) {
    conditions.push(Prisma.sql`${params.vehicleType} = ANY(f."acceptedVehicleTypes")`);
  }
  if (params.isCovered !== undefined) {
    conditions.push(Prisma.sql`f."isCovered" = ${params.isCovered}`);
  }
  if (params.hasSecurityGuard !== undefined) {
    conditions.push(Prisma.sql`f."hasSecurityGuard" = ${params.hasSecurityGuard}`);
  }
  if (params.hasCctv !== undefined) {
    conditions.push(Prisma.sql`f."hasCctv" = ${params.hasCctv}`);
  }
  if (params.allowsOvernight !== undefined) {
    conditions.push(Prisma.sql`f."allowsOvernight" = ${params.allowsOvernight}`);
  }
  if (params.isAccessible !== undefined) {
    conditions.push(Prisma.sql`f."isAccessible" = ${params.isAccessible}`);
  }
  if (params.openNow) {
    conditions.push(buildOpenNowCondition());
  }

  const distanceSelect = hasLocation
    ? Prisma.sql`(
        public.ST_Distance(
          public.geography(public.ST_MakePoint(f."longitude", f."latitude")),
          public.geography(public.ST_MakePoint(${params.lng}, ${params.lat}))
        ) / 1000.0
      )::float8`
    : Prisma.sql`NULL::float8`;

  // Explicit `sort` wins when given; otherwise fall back to the old implicit defaults -
  // nearest-first when searching by location, best-text-match-first when searching by q
  // alone, newest-first for a filterless "browse everything bookable" call. 'rating' is a
  // stub (no Rating model until a later phase, per CLAUDE.md's Phase 2 scope) - it's
  // deliberately neutral, i.e. it doesn't reorder anything beyond the newest-first
  // fallback, rather than fabricating a ranking signal that doesn't exist yet.
  const effectiveSort = params.sort ?? (hasLocation ? 'nearest' : params.q ? 'relevance' : 'newest');
  const orderBy =
    effectiveSort === 'nearest'
      ? Prisma.sql`"distanceKm" ASC`
      : effectiveSort === 'price_asc'
        ? Prisma.sql`f."pricePerHour" ASC`
        : effectiveSort === 'availability_desc'
          ? Prisma.sql`(f."reservableCapacity" - f."reservableOccupied") DESC`
          : effectiveSort === 'relevance'
            ? Prisma.sql`GREATEST(
                public.similarity(f."address", ${params.q}),
                public.similarity(COALESCE(f."landmarks", ''), ${params.q}),
                public.similarity(f."city", ${params.q})
              ) DESC`
            : Prisma.sql`f."createdAt" DESC`;

  const offset = (params.page - 1) * params.pageSize;

  const rows = await prisma.$queryRaw<SearchFacilityRow[]>(Prisma.sql`
    SELECT
      f."id", f."name", f."address", f."city", f."landmarks", f."operatingHours",
      f."latitude", f."longitude",
      f."pricePerHour"::float8 AS "pricePerHour",
      f."reservableCapacity", f."reservableOccupied",
      f."isCovered", f."hasSecurityGuard", f."hasCctv", f."allowsOvernight", f."isAccessible",
      c."id" AS "companyId", c."name" AS "companyName",
      ${distanceSelect} AS "distanceKm"
    FROM "Facility" f
    LEFT JOIN "Company" c ON c."id" = f."companyId"
    WHERE ${Prisma.join(conditions, ' AND ')}
    ORDER BY ${orderBy}
    LIMIT ${params.pageSize} OFFSET ${offset}
  `);

  return rows.map((row) => {
    const availableReservableSpaces = Math.max(0, row.reservableCapacity - row.reservableOccupied);
    return {
      id: row.id,
      name: row.name,
      address: row.address,
      city: row.city,
      landmarks: row.landmarks,
      latitude: row.latitude,
      longitude: row.longitude,
      company: row.companyId ? { id: row.companyId, name: row.companyName } : null,
      distanceKm: row.distanceKm !== null ? Math.round(row.distanceKm * 100) / 100 : null,
      estimatedPricePerHour: row.pricePerHour,
      operatingHours: row.operatingHours,
      availableReservableSpaces,
      // MVP proxy for "instant booking available" (CLAUDE.md's Booking model doesn't
      // exist yet - no approval-required booking flow to distinguish from) - true
      // whenever there's an open reservable slot on an operationally active facility.
      instantBookingAvailable: availableReservableSpaces > 0,
      amenities: {
        isCovered: row.isCovered,
        hasSecurityGuard: row.hasSecurityGuard,
        hasCctv: row.hasCctv,
        allowsOvernight: row.allowsOvernight,
        isAccessible: row.isAccessible,
      },
    };
  });
}

// entrancePhotos/photos historically accepted client-pasted external URLs
// (createFacilitySchema's entrancePhotos: z.array(z.string().url())) and still does. Photos
// added via addEntrancePhoto()/addFacilityPhoto() below store a storage *key* in that same
// array instead - resolved to a fresh signed URL on every read (StorageProvider.getSignedUrl
// "never returns a permanent/public link" - see lib/storage/types.ts) so a stored key never
// goes stale, unlike a cached signed URL would. An already-absolute URL passes through unchanged.
async function resolvePhotoUrls(entries: string[]): Promise<string[]> {
  return Promise.all(
    entries.map((entry) => (/^https?:\/\//i.test(entry) ? entry : getStorageProvider().getSignedUrl(entry))),
  );
}

export async function getFacilityById(facilityId: string) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId }, include: facilityInclude });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }

  const liveCapacity = await capacityService.getFacilityCapacity(facilityId);
  const [entrancePhotos, photos] = await Promise.all([
    resolvePhotoUrls(facility.entrancePhotos),
    resolvePhotoUrls(facility.photos),
  ]);
  return { ...facility, entrancePhotos, photos, liveCapacity };
}

async function getFacilityOrThrow(facilityId: string) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  return facility;
}

/**
 * "Within their company scope" (CLAUDE.md's manager-edit requirement) - bypassed by every
 * Admin Dashboard role (SUPER_ADMIN and the five Phase 13 roles), not just SUPER_ADMIN:
 * none of the six ever has a companyId (CLAUDE.md §5's role model), so they're all
 * platform-wide by construction, not "scoped to no company." Whether a given
 * ADMIN_DASHBOARD_ROLES member should even reach a given action is the route's
 * requireRole()/requirePermission() job, not this function's - this only answers "is the
 * actor's own company the right one," which doesn't apply to a role that doesn't have one.
 */
export function assertCompanyScope(facility: { companyId: string | null; providerId: string }, actor: { id: string; role: Role; companyId?: string | null }) {
  if ((ADMIN_DASHBOARD_ROLES as readonly Role[]).includes(actor.role)) return;
  const inScope = (facility.companyId && facility.companyId === actor.companyId) || facility.providerId === actor.id;
  if (!inScope) {
    throw new AppError('Unauthorized to modify this facility', 403);
  }
}

const MAX_ENTRANCE_PHOTOS = 8;

/**
 * Uploads one entrance/facility photo (create-flow and edit-flow both call this once per
 * file, after the facility itself already exists - the storage key convention is
 * `entrance-photos/{facilityId}/...`, see lib/storage/prefixes.ts, so a facility id is a
 * hard prerequisite). Uses Prisma's atomic array `push` rather than read-modify-write, so
 * two concurrent uploads for the same facility can never clobber each other.
 */
export async function addEntrancePhoto(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  file: Express.Multer.File,
  req: Request,
) {
  const facility = await getFacilityOrThrow(facilityId);
  assertCompanyScope(facility, actor);

  if (facility.entrancePhotos.length >= MAX_ENTRANCE_PHOTOS) {
    throw new AppError(`A facility can have at most ${MAX_ENTRANCE_PHOTOS} entrance photos`, 409);
  }

  const key = entrancePhotoKey(facilityId, file.originalname);
  await getStorageProvider().putObject({ key, body: file.buffer, contentType: file.mimetype });

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: { entrancePhotos: { push: key } },
  });

  await AuditLogger.record({
    actor,
    action: 'facility.entrance_photo_upload',
    entityType: 'Facility',
    entityId: facilityId,
    companyId: updated.companyId,
    afterState: { key, photoCount: updated.entrancePhotos.length },
    req,
  });

  return { key, url: await getStorageProvider().getSignedUrl(key) };
}

const MAX_FACILITY_PHOTOS = 8;

/**
 * Uploads one descriptive "what does this spot look like" photo - distinct from
 * addEntrancePhoto() above, which shows how to get in. Shown to drivers so they can
 * visually confirm they've found the right place. Same atomic-push pattern as
 * addEntrancePhoto so concurrent uploads for the same facility can't clobber each other.
 */
export async function addFacilityPhoto(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  file: Express.Multer.File,
  req: Request,
) {
  const facility = await getFacilityOrThrow(facilityId);
  assertCompanyScope(facility, actor);

  if (facility.photos.length >= MAX_FACILITY_PHOTOS) {
    throw new AppError(`A facility can have at most ${MAX_FACILITY_PHOTOS} photos`, 409);
  }

  const key = facilityPhotoKey(facilityId, file.originalname);
  await getStorageProvider().putObject({ key, body: file.buffer, contentType: file.mimetype });

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: { photos: { push: key } },
  });

  await AuditLogger.record({
    actor,
    action: 'facility.photo_upload',
    entityType: 'Facility',
    entityId: facilityId,
    companyId: updated.companyId,
    afterState: { key, photoCount: updated.photos.length },
    req,
  });

  return { key, url: await getStorageProvider().getSignedUrl(key) };
}

export async function updateFacility(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  data: Partial<CreateFacilityDto>,
  req: Request,
) {
  const facility = await getFacilityOrThrow(facilityId);
  assertCompanyScope(facility, actor);

  // Reassigning which company a facility belongs to is an admin action ("Admin creates/
  // edits facilities and assigns them to companies") - a manager edits their own
  // facility's details, never its company.
  if (data.companyId !== undefined && actor.role !== Role.SUPER_ADMIN) {
    throw new AppError('Only a super admin can reassign a facility to a different company', 403);
  }
  if (data.companyId) {
    await assertCompanyActive(data.companyId);
  }

  const newTotal = data.totalCapacity ?? facility.totalCapacity;
  const newReservable = data.reservableCapacity ?? facility.reservableCapacity;
  const newWalkin = data.walkinCapacity ?? facility.walkinCapacity;

  if (newReservable + newWalkin !== newTotal) {
    throw new AppError('reservableCapacity + walkinCapacity must equal totalCapacity', 400);
  }
  if (newReservable < facility.reservableOccupied) {
    throw new AppError(`Cannot reduce reservableCapacity below current occupied count (${facility.reservableOccupied})`, 409);
  }
  if (newWalkin < facility.walkinOccupied) {
    throw new AppError(`Cannot reduce walkinCapacity below current occupied count (${facility.walkinOccupied})`, 409);
  }

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: {
      companyId: data.companyId ?? undefined,
      name: data.name ?? undefined,
      description: data.description ?? undefined,
      address: data.address ?? undefined,
      city: data.city ?? undefined,
      latitude: data.latitude ?? undefined,
      longitude: data.longitude ?? undefined,
      landmarks: data.landmarks ?? undefined,
      entranceLocations: (data.entranceLocations as Prisma.InputJsonValue) ?? undefined,
      entrancePhotos: data.entrancePhotos ?? undefined,
      photos: data.photos ?? undefined,
      operatingHours: (data.operatingHours as Prisma.InputJsonValue) ?? undefined,
      acceptedVehicleTypes: data.acceptedVehicleTypes ?? undefined,
      securityInfo: (data.securityInfo as Prisma.InputJsonValue) ?? undefined,
      rules: data.rules ?? undefined,
      cancellationPolicy: data.cancellationPolicy ?? undefined,
      supportContact: data.supportContact ?? undefined,
      videoEntranceUrl: data.videoEntranceUrl ?? undefined,
      isCovered: data.isCovered ?? undefined,
      hasSecurityGuard: data.hasSecurityGuard ?? undefined,
      hasCctv: data.hasCctv ?? undefined,
      allowsOvernight: data.allowsOvernight ?? undefined,
      isAccessible: data.isAccessible ?? undefined,
      gracePeriodMinutes: data.gracePeriodMinutes ?? undefined,
      totalCapacity: newTotal,
      reservableCapacity: newReservable,
      walkinCapacity: newWalkin,
      pricePerHour: data.pricePerHour ?? undefined,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'facility.update',
    entityType: 'Facility',
    entityId: facilityId,
    companyId: updated.companyId,
    beforeState: { companyId: facility.companyId, totalCapacity: facility.totalCapacity },
    afterState: { updatedFields: Object.keys(data) },
    req,
  });

  return updated;
}

/**
 * Manual re-send of the same "facility closed/changed" notification
 * updateFacilityStatus already fires automatically on a transition - useful when a
 * booking is made *after* the facility already went offline (never covered by that
 * one-time transition hook), or the admin just wants to make sure affected drivers were
 * actually reached. Real recipients only: every driver with a still-live CONFIRMED
 * reservation starting from now onward at this facility, exactly the same "affected"
 * definition the automatic hook uses.
 */
export async function notifyAffectedCustomers(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  req?: Request,
) {
  const facility = await getFacilityOrThrow(facilityId);
  assertCompanyScope(facility, actor);

  const affectedBookings = await prisma.booking.findMany({
    where: { facilityId, status: 'CONFIRMED', startTime: { gte: new Date() } },
    select: { driverId: true, bookingNumber: true },
  });

  for (const booking of affectedBookings) {
    await NotificationService.sendSafe({
      userId: booking.driverId,
      type: 'FACILITY_CLOSED',
      title: `Alert: ${facility.name} is currently closed`,
      body: `${facility.name} is currently closed. Your reservation ${booking.bookingNumber} may be affected - please contact support for a refund or an alternative facility.`,
      payload: { facilityId, bookingNumber: booking.bookingNumber, operationalStatus: facility.operationalStatus },
    });
  }

  await AuditLogger.record({
    actor,
    action: 'facility.notify_affected_customers',
    entityType: 'Facility',
    entityId: facilityId,
    companyId: facility.companyId,
    afterState: { notifiedCount: affectedBookings.length, operationalStatus: facility.operationalStatus },
    req,
  });

  return { notifiedCount: affectedBookings.length };
}

export async function updateFacilityStatus(
  facilityId: string,
  actor: { id: string; role: Role; companyId?: string | null },
  statusData: { status?: FacilityStatus; rejectionReason?: string; operationalStatus?: OperationalStatus },
  req: Request,
) {
  const facility = await getFacilityOrThrow(facilityId);

  // Approve/reject/suspend is an admin-approval action - never company-scoped. Mirrors
  // companies.service.ts::updateCompanyStatus's split: suspending is CAN_SUSPEND_ACCOUNTS,
  // approving/rejecting is CAN_APPROVE_OPERATORS - a real permission check via
  // hasPermission(), not a role-name shortcut (CLAUDE.md's own warning against exactly that).
  if (statusData.status) {
    const requiredPermission = statusData.status === FacilityStatus.SUSPENDED ? Permission.CAN_SUSPEND_ACCOUNTS : Permission.CAN_APPROVE_OPERATORS;
    if (!(await hasPermission(actor.id, requiredPermission))) {
      throw new AppError(`Missing required permission(s): ${requiredPermission}`, 403);
    }
  }
  // The operational open/full/closed/maintenance toggle is a day-to-day manager action -
  // company-scoped like updateFacility.
  if (statusData.operationalStatus) {
    assertCompanyScope(facility, actor);
  }

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: {
      status: statusData.status ?? undefined,
      rejectionReason: statusData.rejectionReason ?? undefined,
      operationalStatus: statusData.operationalStatus ?? undefined,
      reviewedById: statusData.status ? actor.id : undefined,
      reviewedAt: statusData.status ? new Date() : undefined,
    },
  });

  const action =
    statusData.status === FacilityStatus.APPROVED
      ? 'facility.approve'
      : statusData.status === FacilityStatus.REJECTED
        ? 'facility.reject'
        : statusData.status === FacilityStatus.SUSPENDED
          ? 'facility.suspend'
          : 'facility.operational_status_update';

  await AuditLogger.record({
    actor,
    action,
    entityType: 'Facility',
    entityId: facilityId,
    companyId: updated.companyId,
    beforeState: { status: facility.status, operationalStatus: facility.operationalStatus },
    afterState: { status: updated.status, operationalStatus: updated.operationalStatus, rejectionReason: statusData.rejectionReason },
    req,
  });

  // "Facility closed/changed" (Phase 9) - only affected drivers, i.e. those with a
  // still-live CONFIRMED reservation there, not every driver who's ever booked the place.
  if (statusData.operationalStatus && statusData.operationalStatus !== facility.operationalStatus) {
    const affectedBookings = await prisma.booking.findMany({
      where: { facilityId, status: 'CONFIRMED', startTime: { gte: new Date() } },
      select: { driverId: true, bookingNumber: true },
    });
    for (const booking of affectedBookings) {
      await NotificationService.sendSafe({
        userId: booking.driverId,
        type: 'FACILITY_CLOSED',
        title: `Facility status changed: ${updated.name}`,
        body: `${updated.name} is now ${updated.operationalStatus}. Your reservation ${booking.bookingNumber} may be affected - please check the app.`,
        payload: { facilityId, bookingNumber: booking.bookingNumber, operationalStatus: updated.operationalStatus },
      });
    }
  }

  return updated;
}
