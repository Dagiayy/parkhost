import { Request } from 'express';
import { FacilityStatus, OperationalStatus, Role } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { recordAuditLog } from '../../lib/audit';
import * as capacityService from '../capacity/capacity.service';

export interface CreateFacilityDto {
  companyId?: string;
  name: string;
  description?: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  landmarks?: string;
  entranceLocations?: Record<string, unknown>;
  entrancePhotos?: string[];
  operatingHours?: Record<string, unknown>;
  acceptedVehicleTypes?: string[];
  securityInfo?: Record<string, unknown>;
  rules?: string;
  totalCapacity: number;
  reservableCapacity: number;
  walkinCapacity: number;
  pricePerHour: number;
}

export async function createFacility(providerId: string, data: CreateFacilityDto, req?: Request) {
  if (data.reservableCapacity + data.walkinCapacity !== data.totalCapacity) {
    throw new Error('reservableCapacity + walkinCapacity must equal totalCapacity');
  }

  // Get user's company if companyId not provided
  let companyId = data.companyId;
  if (!companyId) {
    const user = await prisma.user.findUnique({ where: { id: providerId }, select: { companyId: true } });
    companyId = user?.companyId ?? undefined;
  }

  const facility = await prisma.facility.create({
    data: {
      providerId,
      companyId: companyId ?? null,
      name: data.name,
      description: data.description,
      address: data.address,
      city: data.city,
      latitude: data.latitude,
      longitude: data.longitude,
      landmarks: data.landmarks,
      entranceLocations: data.entranceLocations ? JSON.stringify(data.entranceLocations) : undefined,
      entrancePhotos: data.entrancePhotos ?? [],
      operatingHours: data.operatingHours ? JSON.stringify(data.operatingHours) : undefined,
      acceptedVehicleTypes: data.acceptedVehicleTypes ?? ['SMALL_CAR', 'SEDAN', 'SUV'],
      securityInfo: data.securityInfo ? JSON.stringify(data.securityInfo) : undefined,
      rules: data.rules,
      totalCapacity: data.totalCapacity,
      reservableCapacity: data.reservableCapacity,
      walkinCapacity: data.walkinCapacity,
      reservableOccupied: 0,
      walkinOccupied: 0,
      pricePerHour: data.pricePerHour,
      status: FacilityStatus.PENDING,
      operationalStatus: OperationalStatus.ACTIVE,
    },
  });

  await recordAuditLog({
    userId: providerId,
    action: 'FACILITY_CREATED',
    success: true,
    ip: req?.ip,
    userAgent: req?.headers['user-agent'],
    metadata: {
      facilityId: facility.id,
      name: facility.name,
      totalCapacity: facility.totalCapacity,
      reservableCapacity: facility.reservableCapacity,
      walkinCapacity: facility.walkinCapacity,
    },
  });

  return facility;
}

export async function listFacilities(
  user?: { id: string; role: Role; companyId?: string | null },
  filters?: { status?: FacilityStatus; city?: string },
) {
  if (!user || user.role === Role.DRIVER) {
    // Public / Driver view: Only approved & active facilities
    return prisma.facility.findMany({
      where: {
        status: FacilityStatus.APPROVED,
        operationalStatus: OperationalStatus.ACTIVE,
        city: filters?.city ? { contains: filters.city, mode: 'insensitive' } : undefined,
      },
      include: {
        company: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  if (user.role === Role.SUPER_ADMIN) {
    return prisma.facility.findMany({
      where: {
        status: filters?.status ?? undefined,
        city: filters?.city ? { contains: filters.city, mode: 'insensitive' } : undefined,
      },
      include: {
        company: { select: { id: true, name: true } },
        provider: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Provider or Attendant: Facilities owned by provider or belonging to user's company
  return prisma.facility.findMany({
    where: {
      OR: [
        { providerId: user.id },
        user.companyId ? { companyId: user.companyId } : {},
      ],
    },
    include: {
      company: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getFacilityById(facilityId: string) {
  const facility = await prisma.facility.findUnique({
    where: { id: facilityId },
    include: {
      company: { select: { id: true, name: true, status: true } },
      provider: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  if (!facility) {
    throw new Error('Facility not found');
  }

  const liveCapacity = await capacityService.getFacilityCapacity(facilityId);

  return {
    ...facility,
    liveCapacity,
  };
}

export async function updateFacility(
  facilityId: string,
  userId: string,
  role: Role,
  data: Partial<CreateFacilityDto>,
  req?: Request,
) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new Error('Facility not found');
  }

  if (role !== Role.SUPER_ADMIN && facility.providerId !== userId) {
    throw new Error('Unauthorized to modify this facility');
  }

  // Handle capacity updates validation
  const newTotal = data.totalCapacity ?? facility.totalCapacity;
  const newReservable = data.reservableCapacity ?? facility.reservableCapacity;
  const newWalkin = data.walkinCapacity ?? facility.walkinCapacity;

  if (newReservable + newWalkin !== newTotal) {
    throw new Error('reservableCapacity + walkinCapacity must equal totalCapacity');
  }

  if (newReservable < facility.reservableOccupied) {
    throw new Error(
      `Cannot reduce reservableCapacity below current occupied count (${facility.reservableOccupied})`,
    );
  }
  if (newWalkin < facility.walkinOccupied) {
    throw new Error(
      `Cannot reduce walkinCapacity below current occupied count (${facility.walkinOccupied})`,
    );
  }

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: {
      name: data.name ?? undefined,
      description: data.description ?? undefined,
      address: data.address ?? undefined,
      city: data.city ?? undefined,
      latitude: data.latitude ?? undefined,
      longitude: data.longitude ?? undefined,
      landmarks: data.landmarks ?? undefined,
      entranceLocations: data.entranceLocations ? JSON.stringify(data.entranceLocations) : undefined,
      entrancePhotos: data.entrancePhotos ?? undefined,
      operatingHours: data.operatingHours ? JSON.stringify(data.operatingHours) : undefined,
      acceptedVehicleTypes: data.acceptedVehicleTypes ?? undefined,
      securityInfo: data.securityInfo ? JSON.stringify(data.securityInfo) : undefined,
      rules: data.rules ?? undefined,
      totalCapacity: newTotal,
      reservableCapacity: newReservable,
      walkinCapacity: newWalkin,
      pricePerHour: data.pricePerHour ?? undefined,
    },
  });

  await recordAuditLog({
    userId,
    action: 'FACILITY_UPDATED',
    success: true,
    ip: req?.ip,
    userAgent: req?.headers['user-agent'],
    metadata: { facilityId, updatedFields: Object.keys(data) },
  });

  return updated;
}

export async function updateFacilityStatus(
  facilityId: string,
  userId: string,
  role: Role,
  statusData: { status?: FacilityStatus; rejectionReason?: string; operationalStatus?: OperationalStatus },
  req?: Request,
) {
  const facility = await prisma.facility.findUnique({ where: { id: facilityId } });
  if (!facility) {
    throw new Error('Facility not found');
  }

  // Admin approval/rejection/suspension
  if (statusData.status) {
    if (role !== Role.SUPER_ADMIN) {
      throw new Error('Only Super Admin can approve, reject, or suspend a facility');
    }
  }

  // Manager or Admin operational status toggle (ACTIVE, CLOSED, MAINTENANCE, FULL)
  if (statusData.operationalStatus && role !== Role.SUPER_ADMIN && facility.providerId !== userId) {
    throw new Error('Unauthorized to change operational status of this facility');
  }

  const updated = await prisma.facility.update({
    where: { id: facilityId },
    data: {
      status: statusData.status ?? undefined,
      rejectionReason: statusData.rejectionReason ?? undefined,
      operationalStatus: statusData.operationalStatus ?? undefined,
      reviewedById: statusData.status ? userId : undefined,
      reviewedAt: statusData.status ? new Date() : undefined,
    },
  });

  await recordAuditLog({
    userId,
    action: 'FACILITY_STATUS_UPDATED',
    success: true,
    ip: req?.ip,
    userAgent: req?.headers['user-agent'],
    metadata: {
      facilityId,
      status: updated.status,
      operationalStatus: updated.operationalStatus,
      rejectionReason: statusData.rejectionReason,
    },
  });

  return updated;
}
