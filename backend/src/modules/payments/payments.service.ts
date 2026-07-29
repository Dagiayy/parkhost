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

export const REFUND_AUTO_APPROVE_LIMIT = 500; // 500 ETB

export interface CreateRefundInput {
  paymentId: string;
  amount: number;
  reason: string;
  actor: Actor;
}

/**
 * Refund endpoint enforcing CLAUDE.md Rule #9:
 * Below threshold (500 ETB), direct approval; at/above threshold, creates a RefundRequest
 * in PENDING_APPROVAL requiring separate admin approval (two distinct actors/actions).
 */
export async function createRefundRequest(input: CreateRefundInput, req?: Request) {
  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: { booking: true },
  });
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }
  if (payment.status !== PaymentStatus.SUCCESSFUL) {
    throw new AppError('Only successful payments can be refunded', 400);
  }

  const refundAmount = new Prisma.Decimal(input.amount);
  if (refundAmount.greaterThan(payment.amount)) {
    throw new AppError('Refund amount cannot exceed original payment amount', 400);
  }

  if (input.amount < REFUND_AUTO_APPROVE_LIMIT) {
    // Auto-approve refund directly below threshold
    const refundRequest = await prisma.refundRequest.create({
      data: {
        paymentId: payment.id,
        amount: refundAmount,
        reason: input.reason,
        status: 'APPROVED',
        requestedById: input.actor.id,
        reviewedById: input.actor.id,
        reviewedAt: new Date(),
      },
    });

    if (payment.bookingId) {
      await prisma.booking.update({
        where: { id: payment.bookingId },
        data: { status: 'REFUNDED' },
      });
    }

    await AuditLogger.record({
      actor: input.actor,
      action: 'payment.refund_auto_approve',
      entityType: 'RefundRequest',
      entityId: refundRequest.id,
      afterState: { paymentId: payment.id, amount: input.amount },
      req,
    });

    return { refundRequest, status: 'APPROVED', autoApproved: true };
  }

  // At/above threshold: create pending approval request
  const refundRequest = await prisma.refundRequest.create({
    data: {
      paymentId: payment.id,
      amount: refundAmount,
      reason: input.reason,
      status: 'PENDING',
      requestedById: input.actor.id,
    },
  });

  await AuditLogger.record({
    actor: input.actor,
    action: 'payment.refund_request_create',
    entityType: 'RefundRequest',
    entityId: refundRequest.id,
    afterState: { paymentId: payment.id, amount: input.amount, status: 'PENDING' },
    req,
  });

  return { refundRequest, status: 'PENDING', autoApproved: false };
}

export async function approveRefundRequest(requestId: string, actor: Actor, req?: Request) {
  const refundRequest = await prisma.refundRequest.findUnique({
    where: { id: requestId },
    include: { payment: true },
  });
  if (!refundRequest) {
    throw new AppError('Refund request not found', 404);
  }
  if (refundRequest.status !== 'PENDING') {
    throw new AppError(`Refund request is already ${refundRequest.status}`, 400);
  }

  // Enforce Rule #9: Creator cannot approve their own high-value refund request!
  if (refundRequest.requestedById === actor.id) {
    throw new AppError('Rule #9 Violation: You cannot approve a refund request created by yourself. Separate admin approval required.', 403);
  }

  const updated = await prisma.refundRequest.update({
    where: { id: requestId },
    data: {
      status: 'APPROVED',
      reviewedById: actor.id,
      reviewedAt: new Date(),
    },
  });

  if (refundRequest.payment.bookingId) {
    await prisma.booking.update({
      where: { id: refundRequest.payment.bookingId },
      data: { status: 'REFUNDED' },
    });
  }

  await AuditLogger.record({
    actor,
    action: 'payment.refund_approve',
    entityType: 'RefundRequest',
    entityId: requestId,
    afterState: { status: 'APPROVED', reviewedById: actor.id },
    req,
  });

  return updated;
}

export async function rejectRefundRequest(requestId: string, reason: string, actor: Actor, req?: Request) {
  const refundRequest = await prisma.refundRequest.findUnique({ where: { id: requestId } });
  if (!refundRequest) {
    throw new AppError('Refund request not found', 404);
  }
  if (refundRequest.status !== 'PENDING') {
    throw new AppError(`Refund request is already ${refundRequest.status}`, 400);
  }

  const updated = await prisma.refundRequest.update({
    where: { id: requestId },
    data: {
      status: 'REJECTED',
      reviewedById: actor.id,
      reviewedAt: new Date(),
      rejectionReason: reason,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'payment.refund_reject',
    entityType: 'RefundRequest',
    entityId: requestId,
    afterState: { status: 'REJECTED', rejectionReason: reason },
    req,
  });

  return updated;
}

export async function listRefundRequests(_actor: Actor) {
  return await prisma.refundRequest.findMany({
    include: {
      payment: { select: { id: true, amount: true, method: true, bookingId: true, sessionId: true } },
      requestedBy: { select: { id: true, name: true, role: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/**
 * Receipt generation service on successful payment and session close.
 */
export async function generateReceipt(paymentId: string) {
  const existing = await prisma.receipt.findUnique({ where: { paymentId } });
  if (existing) return existing;

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      booking: { include: { facility: true, driver: true, vehicle: true } },
      session: { include: { facility: true, vehicle: true } },
    },
  });
  if (!payment || payment.status !== PaymentStatus.SUCCESSFUL) {
    throw new AppError('Receipt can only be generated for successful payments', 400);
  }

  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randNum = Math.floor(1000 + Math.random() * 9000);
  const receiptNumber = `RCT-${dateStr}-${randNum}`;

  const metadata = {
    amount: payment.amount.toNumber(),
    currency: payment.currency,
    method: payment.method,
    facilityName: payment.booking?.facility.name ?? payment.session?.facility.name ?? 'Smart Parking Facility',
    vehiclePlate: payment.booking?.vehicle?.plateNumber ?? payment.session?.plateNumber ?? 'N/A',
    timestamp: payment.createdAt.toISOString(),
  };

  return await prisma.receipt.create({
    data: {
      paymentId: payment.id,
      receiptNumber,
      pdfUrl: `/receipts/${receiptNumber}.pdf`,
      metadata,
    },
  });
}

export async function getReceiptByPaymentId(paymentId: string) {
  const receipt = await prisma.receipt.findUnique({
    where: { paymentId },
    include: { payment: true },
  });
  if (!receipt) {
    // Generate lazily if payment is successful
    return await generateReceipt(paymentId);
  }
  return receipt;
}

/**
 * Settlement Calculation Service: Nightly/on-demand job computing per company per period:
 * gross bookings + walk-in revenue, minus platform commission, equals net operator payout.
 */
export async function calculateCompanySettlements(params: { periodStart: Date; periodEnd: Date; actor: Actor }) {
  const companies = await prisma.company.findMany({
    include: { facilities: { select: { id: true } } },
  });

  const settlements = [];
  for (const company of companies) {
    const facilityIds = company.facilities.map((f) => f.id);
    if (facilityIds.length === 0) continue;

    const payments = await prisma.payment.findMany({
      where: {
        status: PaymentStatus.SUCCESSFUL,
        createdAt: { gte: params.periodStart, lte: params.periodEnd },
        OR: [
          { booking: { facilityId: { in: facilityIds } } },
          { session: { facilityId: { in: facilityIds } } },
        ],
      },
    });

    const grossAmount = payments.reduce((sum, p) => sum + p.amount.toNumber(), 0);
    const commissionRate = company.commissionRate.toNumber(); // e.g. 0.10
    const commissionAmount = grossAmount * commissionRate;
    const netPayable = grossAmount - commissionAmount;

    const settlement = await prisma.settlement.create({
      data: {
        companyId: company.id,
        periodStart: params.periodStart,
        periodEnd: params.periodEnd,
        grossAmount: new Prisma.Decimal(grossAmount),
        commissionAmount: new Prisma.Decimal(commissionAmount),
        netPayable: new Prisma.Decimal(netPayable),
        status: 'PENDING',
      },
    });
    settlements.push(settlement);
  }

  return settlements;
}

export async function listSettlements(actor: Actor) {
  const where = actor.companyId ? { companyId: actor.companyId } : {};
  return await prisma.settlement.findMany({
    where,
    include: { company: { select: { id: true, name: true } }, settledBy: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });
}

export async function settleCompanyPayout(settlementId: string, actor: Actor, req?: Request) {
  const settlement = await prisma.settlement.findUnique({ where: { id: settlementId } });
  if (!settlement) throw new AppError('Settlement not found', 404);
  if (settlement.status === 'SETTLED') throw new AppError('Settlement is already settled', 400);

  const updated = await prisma.settlement.update({
    where: { id: settlementId },
    data: {
      status: 'SETTLED',
      settledAt: new Date(),
      settledById: actor.id,
    },
  });

  await AuditLogger.record({
    actor,
    action: 'settlement.payout',
    entityType: 'Settlement',
    entityId: settlementId,
    afterState: { status: 'SETTLED', netPayable: settlement.netPayable.toNumber() },
    req,
  });

  return updated;
}

