import { Request, Response, NextFunction } from 'express';
import { BookingStatus } from '@prisma/client';
import {
  createBooking,
  createBookingOnBehalf,
  confirmBooking,
  checkInBooking,
  checkOutBooking,
  cancelBooking,
  getBookingById,
  lookupBookingByCode,
  listDriverBookings,
  listFacilityBookings,
  listAdminBookings,
  adminOverrideBooking,
} from './bookings.service';
import {
  createBookingSchema,
  createBookingOnBehalfSchema,
  cancelBookingSchema,
  adminOverrideBookingSchema,
  lookupBookingQuerySchema,
} from './bookings.schemas';

function actorFromReq(req: Request) {
  return { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId };
}

export async function createBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createBookingSchema.parse(req.body);
    const booking = await createBooking(req.user!.id, validated, req);
    res.status(201).json({ message: 'Booking created successfully', booking });
  } catch (error) {
    next(error);
  }
}

export async function createBookingOnBehalfHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = createBookingOnBehalfSchema.parse(req.body);
    const booking = await createBookingOnBehalf(actorFromReq(req), validated, req);
    res.status(201).json({ message: 'Booking created on behalf of driver successfully', booking });
  } catch (error) {
    next(error);
  }
}

export async function confirmBookingMockHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const booking = await confirmBooking(req.params.id, actorFromReq(req), req);
    res.json({ message: 'Booking confirmed successfully (mock)', booking });
  } catch (error) {
    next(error);
  }
}

export async function checkInBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const booking = await checkInBooking(req.params.id, actorFromReq(req), req);
    res.json({ message: 'Booking checked in successfully', booking });
  } catch (error) {
    next(error);
  }
}

export async function checkOutBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const booking = await checkOutBooking(req.params.id, actorFromReq(req), req);
    res.json({ message: 'Booking checked out successfully', booking });
  } catch (error) {
    next(error);
  }
}

export async function lookupBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = lookupBookingQuerySchema.parse(req.query);
    const booking = await lookupBookingByCode(validated.code, actorFromReq(req));
    res.json({ booking });
  } catch (error) {
    next(error);
  }
}

export async function cancelBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = cancelBookingSchema.parse(req.body);
    const booking = await cancelBooking(req.params.id, actorFromReq(req), validated.cancellationReason, req);
    res.json({ message: 'Booking cancelled successfully', booking });
  } catch (error) {
    next(error);
  }
}

export async function getBookingByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const booking = await getBookingById(req.params.id, actorFromReq(req));
    res.json({ booking });
  } catch (error) {
    next(error);
  }
}

export async function listDriverBookingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const statusParam = req.query.status as BookingStatus | undefined;
    const bookings = await listDriverBookings(req.user!.id, statusParam);
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function listFacilityBookingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const statusParam = req.query.status as BookingStatus | undefined;
    const bookings = await listFacilityBookings(req.params.facilityId, actorFromReq(req), statusParam);
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function listAdminBookingsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const statusParam = req.query.status as BookingStatus | undefined;
    const searchParam = req.query.search as string | undefined;
    const bookings = await listAdminBookings(statusParam, searchParam);
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function adminOverrideBookingHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const validated = adminOverrideBookingSchema.parse(req.body);
    const booking = await adminOverrideBooking(req.params.id, actorFromReq(req), validated, req);
    res.json({ message: `Booking override (${validated.action}) completed`, booking });
  } catch (error) {
    next(error);
  }
}
