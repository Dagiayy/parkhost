import { Request, Response, NextFunction } from 'express';
import { BookingStatus } from '@prisma/client';
import {
  createBooking,
  confirmBooking,
  cancelBooking,
  getBookingById,
  listDriverBookings,
  listFacilityBookings,
  listAdminBookings,
  adminOverrideBooking,
} from './bookings.service';
import {
  createBookingSchema,
  cancelBookingSchema,
  adminOverrideBookingSchema,
} from './bookings.schemas';

export async function createBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validated = createBookingSchema.parse(req.body);
    const booking = await createBooking(req.user!.id, validated, req);
    res.status(201).json({
      message: 'Booking created successfully',
      booking,
    });
  } catch (error) {
    next(error);
  }
}

export async function confirmBookingMockHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const booking = await confirmBooking(
      req.params.id,
      { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId },
      req,
    );
    res.json({
      message: 'Booking confirmed successfully (mock)',
      booking,
    });
  } catch (error) {
    next(error);
  }
}

export async function cancelBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validated = cancelBookingSchema.parse(req.body);
    const booking = await cancelBooking(
      req.params.id,
      { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId },
      validated.cancellationReason,
      req,
    );
    res.json({
      message: 'Booking cancelled successfully',
      booking,
    });
  } catch (error) {
    next(error);
  }
}

export async function getBookingByIdHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const booking = await getBookingById(req.params.id, {
      id: req.user!.id,
      role: req.user!.role,
      companyId: req.user!.companyId,
    });
    res.json({ booking });
  } catch (error) {
    next(error);
  }
}

export async function listDriverBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const statusParam = req.query.status as BookingStatus | undefined;
    const bookings = await listDriverBookings(req.user!.id, statusParam);
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function listFacilityBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const statusParam = req.query.status as BookingStatus | undefined;
    const bookings = await listFacilityBookings(
      req.params.facilityId,
      { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId },
      statusParam,
    );
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function listAdminBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const statusParam = req.query.status as BookingStatus | undefined;
    const searchParam = req.query.search as string | undefined;
    const bookings = await listAdminBookings(statusParam, searchParam);
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

export async function adminOverrideBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const validated = adminOverrideBookingSchema.parse(req.body);
    const booking = await adminOverrideBooking(
      req.params.id,
      { id: req.user!.id, role: req.user!.role, companyId: req.user!.companyId },
      validated,
      req,
    );
    res.json({
      message: `Booking override (${validated.action}) completed`,
      booking,
    });
  } catch (error) {
    next(error);
  }
}
