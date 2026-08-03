import { z } from 'zod';
import { BookingStatus, BookingType, PaymentMethod } from '@prisma/client';

export const createBookingSchema = z
  .object({
    vehicleId: z.string().uuid({ message: 'vehicleId must be a valid UUID' }),
    facilityId: z.string().uuid({ message: 'facilityId must be a valid UUID' }),
    startTime: z.string().datetime({ message: 'startTime must be a valid ISO datetime string' }),
    endTime: z.string().datetime({ message: 'endTime must be a valid ISO datetime string' }),
    bookingType: z.nativeEnum(BookingType).optional().default(BookingType.INSTANT),
  })
  .refine(
    (data) => new Date(data.endTime).getTime() > new Date(data.startTime).getTime(),
    {
      message: 'endTime must be strictly after startTime',
      path: ['endTime'],
    },
  )
  .refine(
    (data) => new Date(data.startTime).getTime() >= Date.now() - 5 * 60 * 1000,
    {
      message: 'startTime cannot be in the past',
      path: ['startTime'],
    },
  );

export type CreateBookingDto = z.infer<typeof createBookingSchema>;

// Admin/Manager override: "create booking on behalf of a customer" - same shape as a
// driver's own booking request plus which driver it's actually for.
export const createBookingOnBehalfSchema = createBookingSchema.and(
  z.object({ driverId: z.string().uuid({ message: 'driverId must be a valid UUID' }) }),
);

export type CreateBookingOnBehalfDto = z.infer<typeof createBookingOnBehalfSchema>;

// Backs the admin bookings table (CLAUDE.md's dashboard "Bookings (30 days)" link) -
// dateFrom/dateTo filter on startTime, matching what the table actually displays as
// "Schedule", not createdAt.
export const listAdminBookingsQuerySchema = z.object({
  status: z.nativeEnum(BookingStatus).optional(),
  search: z.string().trim().min(1).max(200).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().max(100000).default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(50),
});

export type ListAdminBookingsQuery = z.infer<typeof listAdminBookingsQuerySchema>;

// Driver-initiated payment resolution - CASH is deliberately excluded (see
// payments.service.ts::processPayment, which rejects it from a DRIVER actor anyway) since
// there's no attendant physically present to have collected it through the driver's own
// app confirmation.
export const confirmBookingSchema = z.object({
  paymentMethod: z.nativeEnum(PaymentMethod).refine((method) => method !== PaymentMethod.CASH, {
    message: 'CASH is not a valid payment method for driver-initiated confirmation',
  }),
});

export type ConfirmBookingDto = z.infer<typeof confirmBookingSchema>;

export const cancelBookingSchema = z.object({
  cancellationReason: z.string().max(500).optional(),
});

export type CancelBookingDto = z.infer<typeof cancelBookingSchema>;

export const adminOverrideBookingSchema = z
  .object({
    action: z.enum(['CANCEL', 'MODIFY_TIMES', 'FORCE_CONFIRM', 'RECORD_NO_SHOW']),
    newStartTime: z.string().datetime().optional(),
    newEndTime: z.string().datetime().optional(),
    reason: z.string().min(5, { message: 'Override reason must be at least 5 characters long' }),
  })
  .refine(
    (data) => {
      if (data.action === 'MODIFY_TIMES') {
        return !!data.newStartTime && !!data.newEndTime;
      }
      return true;
    },
    {
      message: 'newStartTime and newEndTime are required when action is MODIFY_TIMES',
      path: ['action'],
    },
  );

export type AdminOverrideBookingDto = z.infer<typeof adminOverrideBookingSchema>;

// Attendant/manager check-in flow: the gate staff has the QR payload or the 6-digit
// numeric fallback (Booking.qrCode / Booking.numericCode), never the booking's UUID -
// this is how they resolve one to the other before calling check-in/check-out.
export const lookupBookingQuerySchema = z.object({
  code: z.string().min(4).max(200),
});

export type LookupBookingQuery = z.infer<typeof lookupBookingQuerySchema>;

// Manual space-move: an attendant/manager reassigns a booking to a different facility -
// "another available space" in the current flat-capacity-pool data model (see
// bookings.service.ts::moveBookingFacility).
export const moveBookingSchema = z.object({
  newFacilityId: z.string().uuid({ message: 'newFacilityId must be a valid UUID' }),
  reason: z.string().min(3).max(500),
});

export type MoveBookingDto = z.infer<typeof moveBookingSchema>;
