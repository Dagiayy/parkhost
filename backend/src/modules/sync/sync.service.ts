import { Request } from 'express';
import { createHash } from 'crypto';
import { Role, BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger, AuditAction } from '../../lib/audit';
import { assertCompanyScope } from '../facilities/facilities.service';
import { checkInByCode, checkInByPlate, registerWalkIn, checkOutSession } from '../sessions/sessions.service';
import { processPayment } from '../payments/payments.service';
import { BatchSyncInput, OfflineActionInput } from './sync.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

export interface ActionResult {
  idempotencyKey: string;
  actionType: string;
  success: boolean;
  status: string;
  conflictReason?: string;
  data?: any;
}

// Each offline action carries its own client-generated UUID (Rule #8) - dedup goes
// through the same IdempotencyKey model middleware/idempotency.ts uses for a normal HTTP
// request, per CLAUDE.md: "no endpoint writes an audit row any other way" / "must use
// this middleware, not a bespoke one-off dedup check." A batch action isn't itself an
// HTTP request, so the actual Express middleware can't wrap it, but the *storage*
// convention is the same: scoped by (key, endpoint, userId), not a query against
// AuditLog (which is a general-purpose entity log, not an idempotency ledger, and has no
// unique constraint or request-hash check to catch a key reused for a different payload).
const SYNC_IDEMPOTENCY_TTL_HOURS = 24 * 7; // offline queues can sit longer than an online retry window

function offlineEndpoint(actionType: string): string {
  return `sync:${actionType}`;
}

function hashPayload(payload: unknown): string {
  return createHash('sha256').update(JSON.stringify(payload ?? {})).digest('hex');
}

async function executeOfflineAction(action: OfflineActionInput, actor: Actor, req: Request | undefined, deviceId: string | undefined) {
  switch (action.actionType) {
    case 'CHECK_IN': {
      if (action.payload.code) {
        return checkInByCode(actor, action.payload as any, req, deviceId);
      }
      if (action.payload.plateNumber && action.payload.facilityId) {
        return checkInByPlate(actor, action.payload as any, req, deviceId);
      }
      throw new AppError('Check-in requires code or plateNumber + facilityId', 400);
    }

    case 'CHECK_OUT': {
      if (!action.payload.sessionId) {
        throw new AppError('Check-out requires sessionId', 400);
      }
      return checkOutSession(action.payload.sessionId, actor, action.payload as any, req, deviceId);
    }

    case 'WALK_IN':
      return registerWalkIn(actor, action.payload as any, req, deviceId);

    case 'CASH_PAYMENT':
      return processPayment(
        {
          bookingId: action.payload.bookingId,
          sessionId: action.payload.sessionId,
          method: 'CASH',
          amount: action.payload.amount,
          actor,
          deviceId,
        },
        req,
      );

    default:
      throw new AppError(`Unknown offline actionType: ${action.actionType}`, 400);
  }
}

const auditActionMap: Record<string, AuditAction> = {
  CHECK_IN: 'sync.offline_check_in',
  CHECK_OUT: 'sync.offline_check_out',
  WALK_IN: 'sync.offline_walk_in',
  CASH_PAYMENT: 'sync.offline_cash_payment',
};

async function processOneAction(action: OfflineActionInput, actor: Actor, req: Request | undefined, deviceId: string | undefined): Promise<ActionResult> {
  const endpoint = offlineEndpoint(action.actionType);
  const requestHash = hashPayload(action.payload);

  try {
    await prisma.idempotencyKey.create({
      data: {
        key: action.idempotencyKey,
        endpoint,
        userId: actor.id,
        requestHash,
        expiresAt: new Date(Date.now() + SYNC_IDEMPOTENCY_TTL_HOURS * 60 * 60 * 1000),
      },
    });
  } catch (err) {
    if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
      throw err;
    }

    const existing = await prisma.idempotencyKey.findUnique({
      where: { key_endpoint_userId: { key: action.idempotencyKey, endpoint, userId: actor.id } },
    });
    if (!existing) {
      // Cleared between our failed create and this read - fall through and process for real.
    } else if (existing.requestHash !== requestHash) {
      return {
        idempotencyKey: action.idempotencyKey,
        actionType: action.actionType,
        success: false,
        status: 'CONFLICT',
        conflictReason: 'This idempotencyKey was already used with a different action payload',
      };
    } else if (existing.status === 'PENDING') {
      return {
        idempotencyKey: action.idempotencyKey,
        actionType: action.actionType,
        success: false,
        status: 'CONFLICT',
        conflictReason: 'An action with this idempotencyKey is already being processed',
      };
    } else {
      return {
        idempotencyKey: action.idempotencyKey,
        actionType: action.actionType,
        success: true,
        status: 'IDEMPOTENT_REPLAY',
        data: existing.responseBody,
      };
    }
  }

  try {
    const actionData = await executeOfflineAction(action, actor, req, deviceId);

    await prisma.idempotencyKey.update({
      where: { key_endpoint_userId: { key: action.idempotencyKey, endpoint, userId: actor.id } },
      data: { status: 'COMPLETED', responseStatus: 200, responseBody: actionData as Prisma.InputJsonValue },
    });

    await AuditLogger.record({
      actor,
      action: auditActionMap[action.actionType],
      entityType: 'OfflineSync',
      entityId: action.idempotencyKey,
      afterState: {
        idempotencyKey: action.idempotencyKey,
        deviceId: deviceId ?? 'OFFLINE_APP',
        clientTimestamp: action.clientTimestamp,
        actionType: action.actionType,
        resultId: (actionData as any)?.id ?? null,
      },
      req,
    });

    return {
      idempotencyKey: action.idempotencyKey,
      actionType: action.actionType,
      success: true,
      status: 'PROCESSED',
      data: actionData,
    };
  } catch (error: any) {
    const conflictReason = error instanceof AppError ? error.message : (error?.message ?? 'Sync failed');

    if (error instanceof AppError) {
      // A genuine business rejection (already checked in, insufficient capacity, ...) is
      // a permanent outcome for this exact payload - keep the record so a client retry
      // replays the same conflict deterministically instead of re-attempting forever.
      await prisma.idempotencyKey
        .update({
          where: { key_endpoint_userId: { key: action.idempotencyKey, endpoint, userId: actor.id } },
          data: { status: 'COMPLETED', responseStatus: error.status ?? 409, responseBody: { error: conflictReason } },
        })
        .catch(() => {});
    } else {
      // Unexpected/transient failure - clear the record so a real retry can execute.
      await prisma.idempotencyKey
        .deleteMany({ where: { key: action.idempotencyKey, endpoint, userId: actor.id } })
        .catch(() => {});
    }

    return {
      idempotencyKey: action.idempotencyKey,
      actionType: action.actionType,
      success: false,
      status: 'CONFLICT',
      conflictReason,
    };
  }
}

export async function processBatchOfflineSync(input: BatchSyncInput, actor: Actor, req?: Request) {
  const sortedActions = [...input.actions].sort(
    (a, b) => new Date(a.clientTimestamp).getTime() - new Date(b.clientTimestamp).getTime(),
  );

  const results: ActionResult[] = [];
  for (const action of sortedActions) {
    results.push(await processOneAction(action, actor, req, input.deviceId));
  }

  return { syncedCount: results.filter((r) => r.success).length, total: results.length, results };
}

export async function getOfflineCache(facilityId: string, actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const confirmedBookings = await prisma.booking.findMany({
    where: {
      facilityId,
      status: BookingStatus.CONFIRMED,
      startTime: { gte: todayStart, lte: todayEnd },
    },
    select: {
      id: true,
      bookingNumber: true,
      numericCode: true,
      qrCode: true,
      startTime: true,
      endTime: true,
      vehicle: { select: { plateNumber: true } },
    },
  });

  return {
    facilityId,
    syncedAt: new Date().toISOString(),
    confirmedBookings,
  };
}
