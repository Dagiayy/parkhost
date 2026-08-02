import { z } from 'zod';

const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

// A single weekday's hours: fully open, fully closed, or a specific open/close window.
// "close" < "open" is a valid overnight-spanning window (e.g. open 20:00, close 02:00) -
// evaluated as such by searchFacilities' open-now filter, not rejected here.
const dayHoursSchema = z.union([
  z.literal('24h'),
  z.literal('closed'),
  z.object({
    open: z.string().regex(HHMM_REGEX, 'open must be HH:mm (24-hour)'),
    close: z.string().regex(HHMM_REGEX, 'close must be HH:mm (24-hour)'),
  }),
]);

// Fixed day-keyed shape (not the previous free-form z.record) - Phase 4's "open now"
// filter (facilities.service.ts::searchFacilities) needs a real, parseable convention
// to evaluate against; an unconstrained Json blob can't support that. A day with no key
// is treated as closed that day.
export const operatingHoursSchema = z
  .object({
    monday: dayHoursSchema.optional(),
    tuesday: dayHoursSchema.optional(),
    wednesday: dayHoursSchema.optional(),
    thursday: dayHoursSchema.optional(),
    friday: dayHoursSchema.optional(),
    saturday: dayHoursSchema.optional(),
    sunday: dayHoursSchema.optional(),
  })
  .strict();

const acceptedVehicleTypesSchema = z.array(z.enum(['MOTORCYCLE', 'SMALL_CAR', 'SEDAN', 'SUV', 'MINIBUS', 'DELIVERY']));

export const createFacilitySchema = z
  .object({
    companyId: z.string().uuid().optional(),
    name: z.string().min(2).max(120),
    description: z.string().optional(),
    address: z.string().min(2),
    city: z.string().min(2),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    landmarks: z.string().optional(),
    entranceLocations: z.record(z.unknown()).optional(),
    entrancePhotos: z.array(z.string().url()).optional().default([]),
    photos: z.array(z.string().url()).optional().default([]),
    operatingHours: operatingHoursSchema.optional(),
    acceptedVehicleTypes: acceptedVehicleTypesSchema.optional().default(['SMALL_CAR', 'SEDAN', 'SUV']),
    securityInfo: z.record(z.unknown()).optional(),
    rules: z.string().optional(),
    cancellationPolicy: z.string().max(2000).optional(),
    isCovered: z.boolean().optional().default(false),
    hasSecurityGuard: z.boolean().optional().default(false),
    hasCctv: z.boolean().optional().default(false),
    allowsOvernight: z.boolean().optional().default(false),
    isAccessible: z.boolean().optional().default(false),
    // Company-scoped day-to-day toggle (see updateFacilityStatus), not the admin-approval
    // status - safe to let the creator set at creation time, defaults ACTIVE.
    operationalStatus: z.enum(['ACTIVE', 'FULL', 'CLOSED', 'MAINTENANCE']).optional(),
    // Rule #5: arrival grace period, configurable per facility, 15-30 min.
    gracePeriodMinutes: z.number().int().min(15).max(30).optional().default(30),
    totalCapacity: z.number().int().positive(),
    reservableCapacity: z.number().int().nonnegative(),
    walkinCapacity: z.number().int().nonnegative(),
    pricePerHour: z.number().positive(),
  })
  .refine((data) => data.reservableCapacity + data.walkinCapacity === data.totalCapacity, {
    message: 'reservableCapacity + walkinCapacity must equal totalCapacity',
    path: ['totalCapacity'],
  });

export const updateFacilitySchema = z.object({
  companyId: z.string().uuid().optional(),
  name: z.string().min(2).max(120).optional(),
  description: z.string().optional(),
  address: z.string().min(2).optional(),
  city: z.string().min(2).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  landmarks: z.string().optional(),
  entranceLocations: z.record(z.unknown()).optional(),
  entrancePhotos: z.array(z.string().url()).optional(),
  photos: z.array(z.string().url()).optional(),
  operatingHours: operatingHoursSchema.optional(),
  acceptedVehicleTypes: acceptedVehicleTypesSchema.optional(),
  securityInfo: z.record(z.unknown()).optional(),
  rules: z.string().optional(),
  cancellationPolicy: z.string().max(2000).optional(),
  supportContact: z.string().max(200).optional(),
  videoEntranceUrl: z.string().url().optional(),
  isCovered: z.boolean().optional(),
  hasSecurityGuard: z.boolean().optional(),
  hasCctv: z.boolean().optional(),
  allowsOvernight: z.boolean().optional(),
  isAccessible: z.boolean().optional(),
  gracePeriodMinutes: z.number().int().min(15).max(30).optional(),
  totalCapacity: z.number().int().positive().optional(),
  reservableCapacity: z.number().int().nonnegative().optional(),
  walkinCapacity: z.number().int().nonnegative().optional(),
  pricePerHour: z.number().positive().optional(),
});

// Query strings are always text - "true"/"false" as literal strings, not
// z.coerce.boolean() (which treats ANY non-empty string, including the literal text
// "false", as truthy).
const booleanQueryParam = z.enum(['true', 'false']).transform((v) => v === 'true');

// Phase 4: driver-facing discovery. lat/lng drive a PostGIS radius query; q is a free-
// text match against address/city/landmarks (covers both "neighborhood" and "landmark
// text match" from the same fields - the data model doesn't have a distinct
// neighborhood column, see facilities.service.ts::searchFacilities). All filters are
// optional and combine with AND; with none set this is just "nearest-nothing, newest
// first" over every bookable facility.
export const searchFacilitiesQuerySchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lng: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().positive().max(100).default(5),
    q: z.string().trim().min(1).max(200).optional(),
    city: z.string().trim().min(1).max(100).optional(),

    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    // "only show facilities with at least one open reservable space right now" - not a
    // numeric threshold, just the common "available" toggle drivers expect.
    availableOnly: booleanQueryParam.optional(),
    openNow: booleanQueryParam.optional(),
    vehicleType: z.enum(['MOTORCYCLE', 'SMALL_CAR', 'SEDAN', 'SUV', 'MINIBUS', 'DELIVERY']).optional(),
    // Amenities: true and false are both meaningful requests ("covered only" vs.
    // "uncovered only"), unlike availableOnly/openNow above where only true is a
    // sensible ask - so these apply whenever provided, regardless of value.
    isCovered: booleanQueryParam.optional(),
    hasSecurityGuard: booleanQueryParam.optional(),
    hasCctv: booleanQueryParam.optional(),
    allowsOvernight: booleanQueryParam.optional(),
    isAccessible: booleanQueryParam.optional(),

    // Rating comes in a later phase (CLAUDE.md Phase 2 scope) - 'rating' is accepted now
    // and stubbed as a neutral no-op sort (see searchFacilities) so the client contract
    // doesn't have to change once real ratings land.
    sort: z.enum(['nearest', 'price_asc', 'availability_desc', 'rating']).optional(),

    page: z.coerce.number().int().positive().max(1000).default(1),
    pageSize: z.coerce.number().int().positive().max(50).default(20),
  })
  .refine((data) => (data.lat === undefined) === (data.lng === undefined), {
    message: 'lat and lng must be provided together',
    path: ['lat'],
  })
  .refine((data) => data.sort !== 'nearest' || (data.lat !== undefined && data.lng !== undefined), {
    message: 'sort=nearest requires lat and lng',
    path: ['sort'],
  })
  .refine((data) => data.minPrice === undefined || data.maxPrice === undefined || data.minPrice <= data.maxPrice, {
    message: 'minPrice must be less than or equal to maxPrice',
    path: ['minPrice'],
  });

export type SearchFacilitiesQuery = z.infer<typeof searchFacilitiesQuerySchema>;

export const updateFacilityStatusSchema = z.object({
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
  rejectionReason: z.string().optional(),
  operationalStatus: z.enum(['ACTIVE', 'FULL', 'CLOSED', 'MAINTENANCE']).optional(),
});
