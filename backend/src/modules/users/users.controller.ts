import { Request, Response } from 'express';
import { BookingStatus } from '@prisma/client';
import * as usersService from './users.service';
import { listDriverBookings } from '../bookings/bookings.service';
import { listDriverPayments } from '../payments/payments.service';
import { listDriverReviews } from '../reviews/reviews.service';
import { listMyDeviceSessions } from '../auth/deviceSession.service';
import { AppError } from '../../lib/errors';
import { ListAllUsersQuery, UserStatsQuery } from './users.schemas';

export async function createAttendantHandler(req: Request, res: Response) {
  // loginCode and pin are returned exactly once, here - neither is stored in plaintext
  // and there's no "look it up again" endpoint. If the manager loses them before
  // relaying them to the attendant, the only recovery path is deactivating and
  // re-creating the account.
  const { attendant, loginCode, pin } = await usersService.createAttendant(req.user!, req.body, req);
  res.status(201).json({ attendant, loginCode, pin });
}

export async function listAttendantsHandler(req: Request, res: Response) {
  if (!req.user!.companyId) {
    throw new AppError('Your provider account has no company on record', 409);
  }
  const attendants = await usersService.listCompanyAttendants(req.user!.companyId);
  res.json({ attendants });
}

export async function deactivateAttendantHandler(req: Request, res: Response) {
  const attendant = await usersService.deactivateCompanyAttendant(req.user!, req.params.id, req);
  res.json({ attendant });
}

export async function revokeAttendantSessionsHandler(req: Request, res: Response) {
  await usersService.revokeAttendantSessions(req.user!, req.params.id, req);
  res.status(204).send();
}

export async function listAllUsersHandler(req: Request, res: Response) {
  const result = await usersService.listAllUsers(req.query as unknown as ListAllUsersQuery);
  res.json(result);
}

export async function deactivateUserHandler(req: Request, res: Response) {
  const user = await usersService.deactivateUserAsAdmin(req.user!, req.params.id, req);
  res.json({ user });
}

export async function revokeUserSessionsHandler(req: Request, res: Response) {
  await usersService.revokeUserSessionsAsAdmin(req.user!, req.params.id, req);
  res.status(204).send();
}

export async function updateUserRoleHandler(req: Request, res: Response) {
  const user = await usersService.updateUserRole(req.user!, req.params.id, req.body, req);
  res.json({ user });
}

export async function getUserPermissionsHandler(req: Request, res: Response) {
  const result = await usersService.getUserPermissionsAsAdmin(req.params.id);
  res.json(result);
}

export async function updateUserPermissionsHandler(req: Request, res: Response) {
  const result = await usersService.updateUserPermissions(req.user!, req.params.id, req.body, req);
  res.json(result);
}

export async function getUserStatsHandler(req: Request, res: Response) {
  const result = await usersService.getUserStats(req.query as unknown as UserStatsQuery);
  res.json(result);
}

export async function getUserProfileHandler(req: Request, res: Response) {
  const result = await usersService.getUserProfile(req.params.id);
  res.json(result);
}

export async function activateUserHandler(req: Request, res: Response) {
  const user = await usersService.activateUserAsAdmin(req.user!, req.params.id, req);
  res.json({ user });
}

export async function getUserBookingsHandler(req: Request, res: Response) {
  const statusParam = req.query.status as BookingStatus | undefined;
  const bookings = await listDriverBookings(req.params.id, statusParam);
  res.json({ bookings });
}

export async function getUserPaymentsHandler(req: Request, res: Response) {
  const payments = await listDriverPayments(req.params.id);
  res.json({ payments });
}

export async function getUserReviewsHandler(req: Request, res: Response) {
  const reviews = await listDriverReviews(req.params.id);
  res.json({ reviews });
}

export async function getUserSessionsHandler(req: Request, res: Response) {
  const sessions = await listMyDeviceSessions(req.params.id);
  res.json({ sessions });
}

export async function listUserNotesHandler(req: Request, res: Response) {
  const notes = await usersService.listUserNotes(req.params.id);
  res.json({ notes });
}

export async function addUserNoteHandler(req: Request, res: Response) {
  const note = await usersService.addUserNote(req.user!, req.params.id, req.body, req);
  res.status(201).json({ note });
}
