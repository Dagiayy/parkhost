import { z } from 'zod';
import { IncidentType, IncidentStatus, IncidentPriority, Role } from '@prisma/client';

export const fileIncidentSchema = z.object({
  facilityId: z.string().uuid(),
  type: z.nativeEnum(IncidentType),
  photoUrls: z.array(z.string().url()).optional().default([]),
  notes: z.string().min(5).max(2000),
  linkedBookingId: z.string().uuid().optional(),
  linkedSessionId: z.string().uuid().optional(),
});

export const assignIncidentSchema = z.object({
  assignedToUserId: z.string().uuid(),
});

export const appendNoteSchema = z.object({
  note: z.string().min(2).max(1000),
});

export const resolveIncidentSchema = z.object({
  resolutionNotes: z.string().min(5).max(2000),
});

export const setIncidentPrioritySchema = z.object({
  priority: z.nativeEnum(IncidentPriority),
});

export const listIncidentsQuerySchema = z.object({
  status: z.nativeEnum(IncidentStatus).optional(),
  type: z.nativeEnum(IncidentType).optional(),
  priority: z.nativeEnum(IncidentPriority).optional(),
  // "Reporter Type" filter (Driver vs Operator/COMPANY_ADMIN vs Attendant) - reporterRole
  // is set at filing time from whichever app's role called fileIncident, so this is a
  // real, exact filter, not a derived guess.
  reporterRole: z.nativeEnum(Role).optional(),
  facilityId: z.string().uuid().optional(),
  // Admin user-profile page's Disputes & Support tab - "incidents this driver filed."
  reporterId: z.string().uuid().optional(),
  // Admin booking-detail view's "View Linked Incidents."
  linkedBookingId: z.string().uuid().optional(),
  // Admin operator-detail page's Disputes & Incidents tab - "incidents at any of this
  // operator's facilities." Only honored for actors with no companyId of their own (see
  // incidents.service.ts) - never lets a COMPANY_ADMIN/attendant widen past their own scope.
  companyId: z.string().uuid().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(50),
});

export type FileIncidentInput = z.infer<typeof fileIncidentSchema>;
export type ListIncidentsQuery = z.infer<typeof listIncidentsQuerySchema>;
export type SetIncidentPriorityInput = z.infer<typeof setIncidentPrioritySchema>;
