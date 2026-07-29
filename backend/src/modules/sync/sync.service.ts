import { Request } from 'express';
import { Role, BookingStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger, AuditAction } from '../../lib/audit';
import { checkInByCode, checkInByPlate, registerWalkIn, checkOutSession } from '../sessions/sessions.service';
import { processPayment } from '../payments/payments.service';
import { BatchSyncInput } from './sync.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

export interface ActionResult {
  idempotencyKey: string;
  actionType: string;
  success: boolean;
  status: string;
  conflictReason?: string;
  data?: any;
}

export async function processBatchOfflineSync(input: BatchSyncInput, actor: Actor, req?: Request) {
  const sortedActions = [...input.actions].sort(
    (a, b) => new Date(a.clientTimestamp).getTime() - new Date(b.clientTimestamp).getTime(),
  );

  const results: ActionResult[] = [];

  const auditActionMap: Record<string, AuditAction> = {
    CHECK_IN: 'sync.offline_check_in',
    CHECK_OUT: 'sync.offline_check_out',
    WALK_IN: 'sync.offline_walk_in',
    CASH_PAYMENT: 'sync.offline_cash_payment',
  };

  for (const action of sortedActions) {
    try {
      const existingAudit = await prisma.auditLog.findFirst({
        where: { entityId: action.idempotencyKey },
      });
      if (existingAudit) {
        results.push({
          idempotencyKey: action.idempotencyKey,
          actionType: action.actionType,
          success: true,
          status: 'IDEMPOTENT_REPLAY',
          data: existingAudit.afterState,
        });
        continue;
      }

      let actionData: any = null;

      switch (action.actionType) {
        case 'CHECK_IN': {
          if (action.payload.code) {
            actionData = await checkInByCode(actor, action.payload as any, req);
          } else if (action.payload.plateNumber && action.payload.facilityId) {
            actionData = await checkInByPlate(actor, action.payload as any, req);
          } else {
            throw new AppError('Check-in requires code or plateNumber + facilityId', 400);
          }
          break;
        }

        case 'CHECK_OUT': {
          if (action.payload.sessionId) {
            actionData = await checkOutSession(action.payload.sessionId, actor, action.payload as any, req);
          } else {
            throw new AppError('Check-out requires sessionId', 400);
          }
          break;
        }

        case 'WALK_IN': {
          actionData = await registerWalkIn(actor, action.payload as any, req);
          break;
        }

        case 'CASH_PAYMENT': {
          actionData = await processPayment(
            {
              bookingId: action.payload.bookingId,
              sessionId: action.payload.sessionId,
              method: 'CASH',
              amount: action.payload.amount,
              actor,
            },
            req,
          );
          break;
        }

        default:
          throw new AppError(`Unknown offline actionType: ${action.actionType}`, 400);
      }

      await AuditLogger.record({
        actor,
        action: auditActionMap[action.actionType],
        entityType: 'OfflineSync',
        entityId: action.idempotencyKey,
        afterState: {
          idempotencyKey: action.idempotencyKey,
          deviceId: input.deviceId ?? 'OFFLINE_APP',
          clientTimestamp: action.clientTimestamp,
          actionType: action.actionType,
          resultId: actionData?.id ?? null,
        },
        req,
      });

      results.push({
        idempotencyKey: action.idempotencyKey,
        actionType: action.actionType,
        success: true,
        status: 'PROCESSED',
        data: actionData,
      });
    } catch (error: any) {
      const conflictReason = error instanceof AppError ? error.message : (error?.message ?? 'Sync failed');
      results.push({
        idempotencyKey: action.idempotencyKey,
        actionType: action.actionType,
        success: false,
        status: 'CONFLICT',
        conflictReason,
      });
    }
  }

  return { syncedCount: results.filter((r) => r.success).length, total: results.length, results };
}

export async function getOfflineCache(facilityId: string, _actor: Actor) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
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
