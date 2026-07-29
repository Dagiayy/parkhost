import { Request } from 'express';
import { Role, IncidentStatus, IncidentType, BookingStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { NotificationService } from '../notifications/notifications.service';
import { FileIncidentInput, ListIncidentsQuery } from './incidents.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

const DISPUTE_HOOK_TYPES: IncidentType[] = [
  IncidentType.INCORRECT_CHARGE,
  IncidentType.OVERSTAY_DISAGREEMENT,
  IncidentType.PAYMENT_COMPLETED_BOOKING_NOT_CONFIRMED,
];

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

  // Automated Disputed Booking hook
  if (input.linkedBookingId && DISPUTE_HOOK_TYPES.includes(input.type)) {
    await prisma.booking.update({
      where: { id: input.linkedBookingId },
      data: { status: BookingStatus.DISPUTED },
    });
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
  if (query.facilityId) where.facilityId = query.facilityId;

  // Manager company scoping
  if (actor.role !== Role.SUPER_ADMIN && actor.companyId) {
    where.facility = { companyId: actor.companyId };
  }

  const [incidents, total] = await prisma.$transaction([
    prisma.incident.findMany({
      where,
      include: {
        facility: { select: { id: true, name: true } },
        reporter: { select: { id: true, name: true, role: true } },
        assignedToUser: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.incident.count({ where }),
  ]);

  return { incidents, total, page: query.page, pageSize: query.pageSize };
}

export async function assignIncident(incidentId: string, assignedToUserId: string, actor: Actor, req?: Request) {
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) throw new AppError('Incident not found', 404);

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
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) throw new AppError('Incident not found', 404);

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
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) throw new AppError('Incident not found', 404);

  const updated = await prisma.incident.update({
    where: { id: incidentId },
    data: { status: IncidentStatus.ESCALATED },
  });

  // Notify Super Admins
  const superAdmins = await prisma.user.findMany({ where: { role: Role.SUPER_ADMIN }, select: { id: true } });
  for (const admin of superAdmins) {
    await NotificationService.send({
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
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) throw new AppError('Incident not found', 404);

  const updated = await prisma.incident.update({
    where: { id: incidentId },
    data: {
      status: IncidentStatus.RESOLVED,
      resolutionNotes,
      resolvedAt: new Date(),
    },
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
  const incident = await prisma.incident.findUnique({ where: { id: incidentId } });
  if (!incident) throw new AppError('Incident not found', 404);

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
