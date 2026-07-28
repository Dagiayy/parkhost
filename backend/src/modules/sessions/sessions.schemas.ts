import { z } from 'zod';

// Shared across all three "open a session" request shapes below - entryPhoto mirrors
// Facility.entrancePhotos' existing convention (a client-supplied URL string, not a
// multipart upload handled inline here - see lib/storage/prefixes.ts's vehiclePhotoKey
// for when a real attendant-app upload endpoint gets built). damageNotes captures
// pre-existing damage found at hand-off, before any dispute exists.
const sessionExtraFields = {
  entryPhoto: z.string().url().optional(),
  damageNotes: z.string().max(1000).optional(),
};

// Check-in by QR scan or by numeric code are the same request shape and the same
// underlying lookup (Booking.qrCode / Booking.numericCode - see
// bookings.service.ts::lookupBookingByCode) - one schema, one endpoint, for both.
export const checkInByCodeSchema = z.object({
  code: z.string().min(4).max(200),
  ...sessionExtraFields,
});

export type CheckInByCodeInput = z.infer<typeof checkInByCodeSchema>;

export const checkInByPlateSchema = z.object({
  facilityId: z.string().uuid(),
  plateNumber: z.string().trim().min(2).max(20),
  ...sessionExtraFields,
});

export type CheckInByPlateInput = z.infer<typeof checkInByPlateSchema>;

export const walkInRegistrationSchema = z.object({
  facilityId: z.string().uuid(),
  plateNumber: z.string().trim().min(2).max(20),
  ...sessionExtraFields,
});

export type WalkInRegistrationInput = z.infer<typeof walkInRegistrationSchema>;
