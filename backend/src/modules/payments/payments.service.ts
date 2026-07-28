import { Request } from 'express';
import { PaymentMethod, PaymentStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { AppError } from '../../lib/errors';
import { AuditLogger } from '../../lib/audit';
import { getPaymentProvider } from '../../lib/payments';
import { assertCompanyScope } from '../facilities/facilities.service';
import { PaymentWebhookInput, ListPaymentsQuery } from './payments.schemas';

type Actor = { id: string; role: Role; companyId?: string | null };

export interface ProcessPaymentInput {
  bookingId?: string;
  sessionId?: string;
  method: PaymentMethod;
  amount: number;
  actor: Actor;
  description?: string;
}

/**
 * The one place a Payment row is written and (for a real gateway) charged - CASH and
 * MOBILE_MONEY/BANK are different enough to need their own branch, but both funnel
 * through here so there's a single ledger regardless of how the money moved. Callers
 * (bookings.service.ts::confirmBooking/checkOutBooking, sessions.service.ts's walk-in
 * checkout) inspect the returned Payment.status themselves - this function never throws
 * for a failed/pending charge, only for a malformed request (no booking/session to
 * attach to, or a driver trying to self-report cash).
 */
export async function processPayment(input: ProcessPaymentInput, req?: Request) {
  if (!input.bookingId && !input.sessionId) {
    throw new AppError('A payment must be linked to a booking or a session', 400);
  }

  if (input.method === PaymentMethod.CASH) {
    // "Cash payment path: attendant records amount + method, no external gateway call"
    // (Phase 7/8 spec) - a driver has no one to hand cash to through the app, so only
    // staff can record one; recordedById is what "ties it to the attendant" for shift
    // reconciliation.
    if (input.actor.role === Role.DRIVER) {
      throw new AppError('Drivers cannot self-report a cash payment - an attendant or manager must record it', 400);
    }

    const payment = await prisma.payment.create({
      data: {
        bookingId: input.bookingId,
        sessionId: input.sessionId,
        method: PaymentMethod.CASH,
        amount: new Prisma.Decimal(input.amount),
        status: PaymentStatus.SUCCESSFUL,
        recordedById: input.actor.id,
      },
    });

    await AuditLogger.record({
      actor: input.actor,
      action: 'payment.cash_record',
      entityType: 'Payment',
      entityId: payment.id,
      afterState: { bookingId: input.bookingId ?? null, sessionId: input.sessionId ?? null, amount: input.amount },
      req,
    });

    return payment;
  }

  // MOBILE_MONEY / BANK - the PENDING row is created *before* the gateway call, so a
  // charge attempt is never silently lost even if the call itself throws or times out.
  const pending = await prisma.payment.create({
    data: {
      bookingId: input.bookingId,
      sessionId: input.sessionId,
      method: input.method,
      amount: new Prisma.Decimal(input.amount),
      status: PaymentStatus.PENDING,
    },
  });

  await AuditLogger.record({
    actor: input.actor,
    action: 'payment.initiate',
    entityType: 'Payment',
    entityId: pending.id,
    afterState: { method: input.method, amount: input.amount },
    req,
  });

  try {
    const charge = await getPaymentProvider().charge({
      amount: input.amount,
      currency: 'ETB',
      reference: pending.id,
      description: input.description,
    });

    if (charge.status === 'succeeded') {
      const updated = await prisma.payment.update({
        where: { id: pending.id },
        data: { status: PaymentStatus.SUCCESSFUL, providerReference: charge.providerReference },
      });
      await AuditLogger.record({
        actor: input.actor,
        action: 'payment.succeed',
        entityType: 'Payment',
        entityId: pending.id,
        afterState: { providerReference: charge.providerReference },
        req,
      });
      return updated;
    }

    if (charge.status === 'failed') {
      const updated = await prisma.payment.update({
        where: { id: pending.id },
        data: { status: PaymentStatus.FAILED, providerReference: charge.providerReference },
      });
      await AuditLogger.record({
        actor: input.actor,
        action: 'payment.fail',
        entityType: 'Payment',
        entityId: pending.id,
        afterState: { providerReference: charge.providerReference },
        req,
      });
      return updated;
    }

    // 'pending' - a real async gateway hasn't settled yet (the mock provider never
    // returns this). Stays PENDING; handlePaymentWebhook is what settles it later.
    return await prisma.payment.update({ where: { id: pending.id }, data: { providerReference: charge.providerReference } });
  } catch (error) {
    const failureReason = error instanceof Error ? error.message : 'Unknown payment provider error';
    const updated = await prisma.payment.update({
      where: { id: pending.id },
      data: { status: PaymentStatus.FAILED, failureReason },
    });
    await AuditLogger.record({
      actor: input.actor,
      action: 'payment.fail',
      entityType: 'Payment',
      entityId: pending.id,
      afterState: { failureReason },
      req,
    });
    return updated;
  }
}

/**
 * Async settlement for a real gateway (mock never produces a PENDING payment, so this is
 * only exercised by a real Telebirr/CBE-Birr-style webhook once one exists - see
 * lib/payments' provider abstraction). Idempotent by design: webhooks are not guaranteed
 * exactly-once delivery, so a duplicate call against an already-settled payment is a
 * no-op, not an error. Deliberately does *not* know about Booking - see
 * payments.controller.ts::paymentWebhookHandler for why (avoids a circular import;
 * bookings.service.ts already imports processPayment from this file, so this file must
 * never import back from bookings.service.ts).
 */
export async function handlePaymentWebhook(data: PaymentWebhookInput, req?: Request) {
  const payment = await prisma.payment.findFirst({ where: { providerReference: data.providerReference } });
  if (!payment) {
    throw new AppError('Unknown payment reference', 404);
  }
  if (payment.status !== PaymentStatus.PENDING) {
    return payment;
  }

  const newStatus = data.status === 'succeeded' ? PaymentStatus.SUCCESSFUL : PaymentStatus.FAILED;
  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: { status: newStatus, failureReason: data.status === 'failed' ? data.reason : undefined },
  });

  await AuditLogger.record({
    actor: null,
    action: newStatus === PaymentStatus.SUCCESSFUL ? 'payment.succeed' : 'payment.fail',
    entityType: 'Payment',
    entityId: payment.id,
    afterState: { status: newStatus, source: 'webhook' },
    req,
  });

  return updated;
}

export async function listFacilityPayments(facilityId: string, actor: Actor, query: ListPaymentsQuery) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new AppError('Facility not found', 404);
  }
  if (actor.role !== Role.SUPER_ADMIN) {
    assertCompanyScope(facility, actor);
  }

  const where: Prisma.PaymentWhereInput = {
    method: query.method,
    status: query.status,
    recordedById: query.recordedById,
    OR: [{ booking: { facilityId } }, { session: { facilityId } }],
  };

  const [payments, total] = await prisma.$transaction([
    prisma.payment.findMany({
      where,
      include: {
        booking: { select: { id: true, bookingNumber: true } },
        session: { select: { id: true, plateNumber: true } },
        recordedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.payment.count({ where }),
  ]);

  return { payments, total, page: query.page, pageSize: query.pageSize };
}
