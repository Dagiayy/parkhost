import { z } from 'zod';
import { PaymentMethod } from '@prisma/client';

// Shared across all three "open a session" request shapes below - entryPhoto mirrors
// Facility.entrancePhotos' existing convention (a client-supplied URL string, not a
// multipart upload handled inline here - see lib/storage/prefixes.ts's vehiclePhotoKey
// for when a real attendant-app upload endpoint gets built). damageNotes captures
// pre-existing damage found at hand-off, before any dispute exists.
const sessionExtraFields = {
  entryPhoto: z.string().url().optional(),
  damageNotes: z.string().max(1000).optional(),
  // Optional - assigning a specific bay is only meaningful for a facility that has set up
  // ParkingSpace rows at all (see parking-spaces module). Never required, never inferred.
  spaceId: z.string().uuid().optional(),
};

// Check-in by QR scan or by numeric code are the same request shape and the same
// underlying lookup (Booking.qrCode / Booking.numericCode - see
// bookings.service.ts::lookupBookingByCode) - one schema, one endpoint, for both.
// facilityId is required (not inferred from the code alone) so a code belonging to a
// different facility - even one in the same company - is explicitly rejected rather than
// silently checked in wherever the attendant happens to be standing.
export const checkInByCodeSchema = z.object({
  code: z.string().min(4).max(200),
  facilityId: z.string().uuid(),
  ...sessionExtraFields,
});

export type CheckInByCodeInput = z.infer<typeof checkInByCodeSchema>;

export const checkInByPlateSchema = z.object({
  facilityId: z.string().uuid(),
  plateNumber: z.string().trim().min(2).max(20),
  ...sessionExtraFields,
});

export type CheckInByPlateInput = z.infer<typeof checkInByPlateSchema>;

// Phone lookup - the third verification method CLAUDE.md §8 lists alongside code/plate,
// for a driver who can't produce their code (dead phone, app not installed) but can give
// their registered phone number. Same "no reservation found -> use walk-in instead"
// contract as plate lookup (Rule #2: never silently fall back across capacity pools).
export const checkInByPhoneSchema = z.object({
  facilityId: z.string().uuid(),
  phone: z.string().trim().min(6).max(20),
  ...sessionExtraFields,
});

export type CheckInByPhoneInput = z.infer<typeof checkInByPhoneSchema>;

export const walkInRegistrationSchema = z.object({
  facilityId: z.string().uuid(),
  plateNumber: z.string().trim().min(2).max(20),
  ...sessionExtraFields,
});

export type WalkInRegistrationInput = z.infer<typeof walkInRegistrationSchema>;

export const checkOutSessionSchema = z.object({
  // Overwrites the session's damageNotes if provided (e.g. new damage spotted at
  // hand-back that wasn't in the entry note) - omit to leave whatever was captured at
  // check-in/walk-in untouched.
  damageNotes: z.string().max(1000).optional(),
  // Optional here (a booking-linked checkout with no overstay has nothing to charge) -
  // required by the service layer once it knows there's actually an amount owed. CASH is
  // allowed (unlike confirmBookingSchema) since the attendant checking someone out is
  // exactly who could be collecting cash at the gate.
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
});

export type CheckOutSessionInput = z.infer<typeof checkOutSessionSchema>;
