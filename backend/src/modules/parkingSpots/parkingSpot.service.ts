import { Request } from 'express';
import { SpotStatus } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { recordAudit } from '../../lib/audit';
import { AppError } from '../../lib/errors';
import { CreateParkingSpotInput } from './parkingSpot.schemas';

const providerSelect = { id: true, name: true, email: true } as const;

export async function createParkingSpot(providerId: string, input: CreateParkingSpotInput) {
  return prisma.parkingSpot.create({
    data: { ...input, providerId, status: SpotStatus.PENDING },
  });
}

export async function listSpotsForProvider(providerId: string) {
  return prisma.parkingSpot.findMany({
    where: { providerId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listSpotsForAdmin(status?: SpotStatus) {
  return prisma.parkingSpot.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'asc' },
    include: { provider: { select: providerSelect } },
  });
}

export async function getSpotForAdmin(id: string) {
  const spot = await prisma.parkingSpot.findUnique({
    where: { id },
    include: { provider: { select: providerSelect } },
  });
  if (!spot) {
    throw new AppError('Parking spot not found', 404);
  }
  return spot;
}

async function getPendingSpotOrThrow(id: string) {
  const spot = await prisma.parkingSpot.findUnique({ where: { id } });
  if (!spot) {
    throw new AppError('Parking spot not found', 404);
  }
  if (spot.status !== SpotStatus.PENDING) {
    throw new AppError(`Only pending spots can be reviewed - this spot is ${spot.status}`, 409);
  }
  return spot;
}

export async function approveParkingSpot(id: string, adminId: string, req: Request) {
  await getPendingSpotOrThrow(id);

  const updated = await prisma.parkingSpot.update({
    where: { id },
    data: {
      status: SpotStatus.APPROVED,
      reviewedById: adminId,
      reviewedAt: new Date(),
      rejectionReason: null,
    },
    include: { provider: { select: providerSelect } },
  });

  await recordAudit({ userId: adminId, action: 'parkingSpot.approve', success: true, req, metadata: { spotId: id } });
  return updated;
}

export async function rejectParkingSpot(id: string, adminId: string, reason: string, req: Request) {
  await getPendingSpotOrThrow(id);

  const updated = await prisma.parkingSpot.update({
    where: { id },
    data: {
      status: SpotStatus.REJECTED,
      reviewedById: adminId,
      reviewedAt: new Date(),
      rejectionReason: reason,
    },
    include: { provider: { select: providerSelect } },
  });

  await recordAudit({
    userId: adminId,
    action: 'parkingSpot.reject',
    success: true,
    req,
    metadata: { spotId: id, reason },
  });
  return updated;
}
