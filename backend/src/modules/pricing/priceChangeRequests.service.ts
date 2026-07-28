import { Request } from 'express';
import { PriceChangeRequestStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AuditLogger } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { assertCompanyScope } from '../facilities/facilities.service';
import { upsertFacilityPricing } from './pricing.service';
import {
  CreatePriceChangeRequestInput,
  ListPriceChangeRequestsQuery,
  ReviewPriceChangeRequestInput,
  UpsertFacilityPricingInput,
} from './pricing.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

const requestInclude = {
  facility: { select: { id: true, name: true, companyId: true } },
  requestedBy: { select: { id: true, name: true, email: true } },
  reviewedBy: { select: { id: true, name: true, email: true } },
} as const;

/**
 * The only way a manager touches pricing (CLAUDE.md Rule #4) - this never writes
 * FacilityPricing, only queues a PENDING request. Structurally, there is no code path
 * from here to a live price change without going through reviewPriceChangeRequest's
 * CAN_CHANGE_PRICES-gated approval - the enforcement is architectural, not just the
 * route's requireRole/requirePermission checks.
 */
export async function createPriceChangeRequest(
  actor: Actor,
  facilityId: string,
  data: CreatePriceChangeRequestInput,
  req: Request,
) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  assertCompanyScope(facility, actor);

  const request = await prisma.priceChangeRequest.create({
    data: {
      facilityId,
      requestedById: actor.id,
      requestedChanges: data.changes,
      note: data.note,
    },
    include: requestInclude,
  });

  await AuditLogger.record({
    actor,
    action: 'price.change_request',
    entityType: 'PriceChangeRequest',
    entityId: request.id,
    companyId: facility.companyId,
    afterState: { facilityId, changes: data.changes, note: data.note ?? null },
    req,
  });

  return request;
}

export async function listFacilityPriceChangeRequests(facilityId: string, actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  assertCompanyScope(facility, actor);

  return prisma.priceChangeRequest.findMany({
    where: { facilityId },
    include: requestInclude,
    orderBy: { createdAt: 'desc' },
  });
}

/** SUPER_ADMIN's cross-facility pending-approval queue. */
export async function listPriceChangeRequestsQueue(query: ListPriceChangeRequestsQuery) {
  const { status, page, pageSize } = query;
  const where = status ? { status: status as PriceChangeRequestStatus } : undefined;

  const [requests, total] = await prisma.$transaction([
    prisma.priceChangeRequest.findMany({
      where,
      include: requestInclude,
      // Oldest-first within the queue (not newest-first like most list endpoints) -
      // this is a worklist an admin is expected to clear, not a feed to browse.
      orderBy: { createdAt: 'asc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.priceChangeRequest.count({ where }),
  ]);

  return { requests, total, page, pageSize };
}

async function getPendingRequestOrThrow(requestId: string) {
  const request = await prisma.priceChangeRequest.findUnique({ where: { id: requestId } });
  if (!request) {
    throw new AppError('Price change request not found', 404);
  }
  if (request.status !== PriceChangeRequestStatus.PENDING) {
    throw new AppError(`This request was already ${request.status.toLowerCase()} and cannot be reviewed again`, 409);
  }
  return request;
}

/**
 * The admin-approval action Rule #4 requires. Approving replays requestedChanges
 * through the exact same upsertFacilityPricing() the direct-write endpoint uses - one
 * merge codepath, and it's what actually fires the 'price.change' audit entry for the
 * FacilityPricing write itself. This function's own audit entry
 * (price.change_request.approve/reject) is about the *request's* lifecycle, a distinct
 * event from the resulting price write.
 */
export async function reviewPriceChangeRequest(
  requestId: string,
  actor: Actor,
  data: ReviewPriceChangeRequestInput,
  req: Request,
) {
  const request = await getPendingRequestOrThrow(requestId);

  if (data.status === PriceChangeRequestStatus.APPROVED) {
    // requestedChanges was validated by createPriceChangeRequestSchema at write time and
    // has never been touched since - trusted, not re-validated, same as other Json
    // columns elsewhere in this codebase (e.g. AuditLog's beforeState/afterState).
    await upsertFacilityPricing(request.facilityId, actor, request.requestedChanges as UpsertFacilityPricingInput, req);
  }

  const updated = await prisma.priceChangeRequest.update({
    where: { id: requestId },
    data: {
      status: data.status,
      reviewedById: actor.id,
      reviewedAt: new Date(),
      rejectionReason: data.status === PriceChangeRequestStatus.REJECTED ? data.rejectionReason : undefined,
    },
    include: requestInclude,
  });

  await AuditLogger.record({
    actor,
    action: data.status === PriceChangeRequestStatus.APPROVED ? 'price.change_request.approve' : 'price.change_request.reject',
    entityType: 'PriceChangeRequest',
    entityId: requestId,
    companyId: updated.facility.companyId,
    beforeState: { status: request.status },
    afterState: { status: updated.status, rejectionReason: updated.rejectionReason },
    req,
  });

  return updated;
}
