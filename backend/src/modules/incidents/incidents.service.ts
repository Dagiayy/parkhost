import { Request } from 'express';
import { Role, IncidentStatus, IncidentType, IncidentPriority, BookingStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { NotificationService } from '../notifications/notifications.service';
import { assertCompanyScope } from '../facilities/facilities.service';
import { validateBookingStatusTransition } from '../bookings/bookingStateMachine';
import { FileIncidentInput, ListIncidentsQuery } from './incidents.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

const DISPUTE_HOOK_TYPES: IncidentType[] = [
  IncidentType.INCORRECT_CHARGE,
  IncidentType.OVERSTAY_DISAGREEMENT,
  IncidentType.PAYMENT_COMPLETED_BOOKING_NOT_CONFIRMED,
];

/**
 * Real, documented default applied at filing time - not an admin-facing "setting," just a
 * deterministic starting point by category so the queue is triageable immediately, before
 * any human has looked at it. Always overridable afterward via setIncidentPriority.
 */
const TYPE_PRIORITY_DEFAULTS: Record<IncidentType, IncidentPriority> = {
  RESERVED_SPACE_UNAVAILABLE: IncidentPriority.HIGH,
  LOCATION_CLOSED: IncidentPriority.HIGH,
  PAYMENT_COMPLETED_BOOKING_NOT_CONFIRMED: IncidentPriority.HIGH,
  VEHICLE_DAMAGE: IncidentPriority.HIGH,
  SECURITY_CONCERN: IncidentPriority.HIGH,
  INCORRECT_CHARGE: IncidentPriority.MEDIUM,
  OVERSTAY_DISAGREEMENT: IncidentPriority.MEDIUM,
  STAFF_BEHAVIOR: IncidentPriority.MEDIUM,
  WRONG_LOCATION_INFO: IncidentPriority.LOW,
  GENERAL_DISPUTE: IncidentPriority.LOW,
};

const incidentDetailInclude = {
  facility: { select: { id: true, name: true, companyId: true, providerId: true, city: true, address: true } },
  reporter: { select: { id: true, name: true, role: true, phone: true, email: true } },
  assignedToUser: { select: { id: true, name: true, phone: true, email: true } },
  linkedBooking: {
    select: {
      id: true, bookingNumber: true, status: true, startTime: true, endTime: true, total: true,
      driver: { select: { id: true, name: true, phone: true, email: true } },
      vehicle: { select: { id: true, plateNumber: true, vehicleType: true } },
      payments: { select: { id: true, method: true, status: true, amount: true, providerReference: true, createdAt: true } },
    },
  },
  linkedSession: {
    select: {
      id: true, plateNumber: true, entryTime: true, exitTime: true,
      payments: { select: { id: true, method: true, status: true, amount: true, providerReference: true, createdAt: true } },
    },
  },
} as const;

/** Fetches the incident's facility for a company-scope check - every triage mutation below (assign/note/escalate/resolve/reopen) needs "does this actor's company own the facility this incident was filed at," not just "does their role allow this action type." */
async function getIncidentOrThrow(incidentId: string, actor: Actor) {
  const incident = await prisma.incident.findUnique({
    where: { id: incidentId },
    include: { facility: { select: { companyId: true, providerId: true } } },
  });
  if (!incident) throw new AppError('Incident not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(incident.facility, actor);
  }
  return incident;
}

export async function fileIncident(input: FileIncidentInput, actor: Actor, req?: Request) {
  const facility = await prisma.facility.findUnique({ where: { id: input.facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }

  const incident = await prisma.incident.create({
    data: {
      reporterId: actor.id,
      reporterRole: actor.role,
      type: input.type,
      priority: TYPE_PRIORITY_DEFAULTS[input.type],
      facilityId: input.facilityId,
      photoUrls: input.photoUrls ?? [],
      notes: input.notes,
      linkedBookingId: input.linkedBookingId,
      linkedSessionId: input.linkedSessionId,
      status: IncidentStatus.OPEN,
    },
    include: {
      facility: { select: { id: true, name: true } },
      reporter: { select: { id: true, name: true, role: true } },
    },
  });

  // Automated Disputed Booking hook - only actually applied if DISPUTED is a valid
  // transition from the booking's current status (CLAUDE.md: "reject any transition not
  // explicitly allowed"). A booking still PENDING_PAYMENT, already EXPIRED, or already
  // REFUNDED can't meaningfully become DISPUTED - the incident itself still gets filed
  // either way, this only skips the booking-side status flip.
  if (input.linkedBookingId && DISPUTE_HOOK_TYPES.includes(input.type)) {
    const linkedBooking = await prisma.booking.findUnique({
      where: { id: input.linkedBookingId },
      include: { facility: { select: { companyId: true } } },
    });
    if (linkedBooking) {
      try {
        validateBookingStatusTransition(linkedBooking.status, BookingStatus.DISPUTED);
        const updatedBooking = await prisma.booking.update({
          where: { id: input.linkedBookingId },
          data: { status: BookingStatus.DISPUTED },
        });
        await AuditLogger.record({
          actor,
          action: 'booking.dispute',
          entityType: 'Booking',
          entityId: input.linkedBookingId,
          companyId: linkedBooking.facility.companyId,
          beforeState: { status: linkedBooking.status },
          afterState: { status: updatedBooking.status, incidentId: incident.id },
          req,
        });
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
      }
    }
  }

  await AuditLogger.record({
    actor,
    action: 'incident.file',
    entityType: 'Incident',
    entityId: incident.id,
    afterState: { type: input.type, facilityId: input.facilityId },
    req,
  });

  return incident;
}

export async function listIncidents(query: ListIncidentsQuery, actor: Actor) {
  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.type) where.type = query.type;
  if (query.priority) where.priority = query.priority;
  if (query.reporterRole) where.reporterRole = query.reporterRole;
  if (query.facilityId) where.facilityId = query.facilityId;
  if (query.reporterId) where.reporterId = query.reporterId;
  if (query.linkedBookingId) where.linkedBookingId = query.linkedBookingId;
  if (query.dateFrom || query.dateTo) {
    where.createdAt = { ...(query.dateFrom ? { gte: query.dateFrom } : {}), ...(query.dateTo ? { lte: query.dateTo } : {}) };
  }

  // Manager company scoping
  if (actor.role !== Role.SUPER_ADMIN && actor.companyId) {
    where.facility = { companyId: actor.companyId };
  } else if (query.companyId && !actor.companyId) {
    // Only an actor with no company of their own (a real platform admin role) can look up
    // a specific operator's incidents this way - never lets the branch above be widened.
    where.facility = { companyId: query.companyId };
  }

  const [incidents, total] = await prisma.$transaction([
    prisma.incident.findMany({
      where,
      include: {
        facility: { select: { id: true, name: true } },
        reporter: { select: { id: true, name: true, role: true, phone: true, email: true } },
        assignedToUser: { select: { id: true, name: true } },
        linkedBooking: { select: { id: true, bookingNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.incident.count({ where }),
  ]);

  return { incidents, total, page: query.page, pageSize: query.pageSize };
}

/** Full single-ticket view (Section A-D of the dispute detail page) - the list endpoint above deliberately keeps its include lean since it's fetched at queue scale; this one is fetched once per ticket, so the wider linkedBooking/linkedSession/payments join is fine. */
export async function getIncidentById(incidentId: string, actor: Actor) {
  const incident = await prisma.incident.findUnique({ where: { id: incidentId }, include: incidentDetailInclude });
  if (!incident) throw new AppError('Incident not found', 404);
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(incident.facility, actor);
  }
  return incident;
}

export async function setIncidentPriority(incidentId: string, priority: IncidentPriority, actor: Actor, req?: Request) {
  const incident = await getIncidentOrThrow(incidentId, actor);

  const updated = await prisma.incident.update({ where: { id: incidentId }, data: { priority } });

  await AuditLogger.record({
    actor,
    action: 'incident.priority_change',
    entityType: 'Incident',
    entityId: incidentId,
    beforeState: { priority: incident.priority },
    afterState: { priority },
    req,
  });

  return updated;
}

export async function assignIncident(incidentId: string, assignedToUserId: string, actor: Actor, req?: Request) {
  await getIncidentOrThrow(incidentId, actor);

  const updated = await prisma.incident.update({
    where: { id: incidentId },
    data: {
      assignedToUserId,
      status: IncidentStatus.ASSIGNED,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'incident.assign',
    entityType: 'Incident',
    entityId: incidentId,
    afterState: { assignedToUserId, status: IncidentStatus.ASSIGNED },
    req,
  });

  return updated;
}

export async function appendIncidentNote(incidentId: string, note: string, actor: Actor, req?: Request) {
  const incident = await getIncidentOrThrow(incidentId, actor);

  const updatedNotes = `${incident.notes}\n\n[Note by ${actor.role} at ${new Date().toISOString()}]: ${note}`;

  const updated = await prisma.incident.update({
    where: { id: incidentId },
    data: {
      notes: updatedNotes,
      status: IncidentStatus.IN_REVIEW,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'incident.note_append',
    entityType: 'Incident',
    entityId: incidentId,
    afterState: { note },
    req,
  });

  return updated;
}

export async function escalateIncident(incidentId: string, actor: Actor, req?: Request) {
  await getIncidentOrThrow(incidentId, actor);

  const updated = await prisma.incident.update({
    where: { id: incidentId },
    data: { status: IncidentStatus.ESCALATED },
  });

  // Notify Super Admins
  const superAdmins = await prisma.user.findMany({ where: { role: Role.SUPER_ADMIN }, select: { id: true } });
  for (const admin of superAdmins) {
    await NotificationService.sendSafe({
      userId: admin.id,
      type: 'INCIDENT_ESCALATED',
      title: 'Incident Escalated',
      body: `Incident ${incidentId} has been escalated for administrative review.`,
      payload: { incidentId },
    });
  }

  await AuditLogger.record({
    actor,
    action: 'incident.escalate',
    entityType: 'Incident',
    entityId: incidentId,
    afterState: { status: IncidentStatus.ESCALATED },
    req,
  });

  return updated;
}

export async function resolveIncident(incidentId: string, resolutionNotes: string, actor: Actor, req?: Request) {
  const incident = await getIncidentOrThrow(incidentId, actor);

  const updated = await prisma.incident.update({
    where: { id: incidentId },
    data: {
      status: IncidentStatus.RESOLVED,
      resolutionNotes,
      resolvedAt: new Date(),
    },
  });

  // The one point in this ticket's lifecycle a real notification actually reaches the
  // reporter (escalate above only pages Super Admins) - closes the loop the dispute
  // workflow itself describes ("driver receives notification of decision").
  await NotificationService.sendSafe({
    userId: incident.reporterId,
    type: 'INCIDENT_RESOLVED',
    title: 'Your report has been resolved',
    body: `Your ${incident.type.replace(/_/g, ' ').toLowerCase()} report has been resolved: ${resolutionNotes}`,
    payload: { incidentId },
  });

  await AuditLogger.record({
    actor,
    action: 'incident.resolve',
    entityType: 'Incident',
    entityId: incidentId,
    afterState: { status: IncidentStatus.RESOLVED, resolutionNotes },
    req,
  });

  return updated;
}

export async function reopenIncident(incidentId: string, actor: Actor, req?: Request) {
  await getIncidentOrThrow(incidentId, actor);

  const updated = await prisma.incident.update({
    where: { id: incidentId },
    data: { status: IncidentStatus.REOPENED },
  });

  await AuditLogger.record({
    actor,
    action: 'incident.reopen',
    entityType: 'Incident',
    entityId: incidentId,
    afterState: { status: IncidentStatus.REOPENED },
    req,
  });

  return updated;
}
