import { Request } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';

export class CapacityExhaustedError extends Error {
  constructor(message = 'Capacity exhausted for requested space pool') {
    super(message);
    this.name = 'CapacityExhaustedError';
  }
}

export class FacilityNotFoundError extends Error {
  constructor(message = 'Facility not found') {
    super(message);
    this.name = 'FacilityNotFoundError';
  }
}

export async function reserveSpace(facilityId: string): Promise<void> {
  const count = await prisma.$executeRaw`
    UPDATE "Facility"
    SET "reservableOccupied" = "reservableOccupied" + 1,
        "updatedAt" = NOW()
    WHERE "id" = ${facilityId}
      AND "reservableOccupied" < "reservableCapacity"
      AND "status" = 'APPROVED'::"FacilityStatus"
      AND "operationalStatus" = 'ACTIVE'::"OperationalStatus"
  `;

  if (Number(count) === 0) {
    const exists = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!exists) {
      throw new FacilityNotFoundError(`Facility with ID ${facilityId} not found`);
    }
    throw new CapacityExhaustedError(
      'No reservable capacity available or facility is currently inactive/closed',
    );
  }
}

export async function releaseSpace(facilityId: string): Promise<void> {
  const count = await prisma.$executeRaw`
    UPDATE "Facility"
    SET "reservableOccupied" = GREATEST("reservableOccupied" - 1, 0),
        "updatedAt" = NOW()
    WHERE "id" = ${facilityId}
      AND "reservableOccupied" > 0
  `;

  if (Number(count) === 0) {
    const exists = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!exists) {
      throw new FacilityNotFoundError(`Facility with ID ${facilityId} not found`);
    }
  }
}

export async function occupyWalkin(facilityId: string): Promise<void> {
  const count = await prisma.$executeRaw`
    UPDATE "Facility"
    SET "walkinOccupied" = "walkinOccupied" + 1,
        "updatedAt" = NOW()
    WHERE "id" = ${facilityId}
      AND "walkinOccupied" < "walkinCapacity"
      AND "status" = 'APPROVED'::"FacilityStatus"
      AND "operationalStatus" = 'ACTIVE'::"OperationalStatus"
  `;

  if (Number(count) === 0) {
    const exists = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!exists) {
      throw new FacilityNotFoundError(`Facility with ID ${facilityId} not found`);
    }
    throw new CapacityExhaustedError(
      'No walk-in capacity available or facility is currently inactive/closed',
    );
  }
}

export async function releaseWalkin(facilityId: string): Promise<void> {
  const count = await prisma.$executeRaw`
    UPDATE "Facility"
    SET "walkinOccupied" = GREATEST("walkinOccupied" - 1, 0),
        "updatedAt" = NOW()
    WHERE "id" = ${facilityId}
      AND "walkinOccupied" > 0
  `;

  if (Number(count) === 0) {
    const exists = await prisma.facility.findUnique({ where: { id: facilityId } });
    if (!exists) {
      throw new FacilityNotFoundError(`Facility with ID ${facilityId} not found`);
    }
  }
}

export async function getFacilityCapacity(facilityId: string) {
  const facility = await prisma.facility.findUnique({
    where: { id: facilityId },
    select: {
      id: true,
      name: true,
      totalCapacity: true,
      reservableCapacity: true,
      walkinCapacity: true,
      reservableOccupied: true,
      walkinOccupied: true,
      status: true,
      operationalStatus: true,
    },
  });

  if (!facility) {
    throw new FacilityNotFoundError(`Facility with ID ${facilityId} not found`);
  }

  return {
    facilityId: facility.id,
    name: facility.name,
    totalCapacity: facility.totalCapacity,
    reservableCapacity: facility.reservableCapacity,
    walkinCapacity: facility.walkinCapacity,
    reservableOccupied: facility.reservableOccupied,
    walkinOccupied: facility.walkinOccupied,
    reservableAvailable: Math.max(0, facility.reservableCapacity - facility.reservableOccupied),
    walkinAvailable: Math.max(0, facility.walkinCapacity - facility.walkinOccupied),
    status: facility.status,
    operationalStatus: facility.operationalStatus,
  };
}
