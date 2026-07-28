import { describe, it, expect } from 'vitest';
import { checkInByCodeSchema, checkInByPlateSchema, walkInRegistrationSchema } from './sessions.schemas';

describe('checkInByCodeSchema', () => {
  it('accepts a bare code (QR payload or numeric code)', () => {
    expect(checkInByCodeSchema.safeParse({ code: '482913' }).success).toBe(true);
    expect(checkInByCodeSchema.safeParse({ code: 'PARKSPOT:BK-20260728-AB12:driverid:deadbeef' }).success).toBe(true);
  });

  it('accepts optional entryPhoto and damageNotes', () => {
    const result = checkInByCodeSchema.safeParse({
      code: '482913',
      entryPhoto: 'https://cdn.example.com/photo.jpg',
      damageNotes: 'Small scratch on rear bumper, pre-existing',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a code that is too short', () => {
    expect(checkInByCodeSchema.safeParse({ code: '12' }).success).toBe(false);
  });

  it('rejects a non-URL entryPhoto', () => {
    expect(checkInByCodeSchema.safeParse({ code: '482913', entryPhoto: 'not-a-url' }).success).toBe(false);
  });
});

describe('checkInByPlateSchema', () => {
  it('requires facilityId and plateNumber', () => {
    expect(checkInByPlateSchema.safeParse({ facilityId: '123e4567-e89b-12d3-a456-426614174000', plateNumber: 'AA-12345' }).success).toBe(true);
    expect(checkInByPlateSchema.safeParse({ plateNumber: 'AA-12345' }).success).toBe(false);
    expect(checkInByPlateSchema.safeParse({ facilityId: '123e4567-e89b-12d3-a456-426614174000' }).success).toBe(false);
  });
});

describe('walkInRegistrationSchema', () => {
  it('requires facilityId and plateNumber, no bookingId concept at all', () => {
    const result = walkInRegistrationSchema.safeParse({
      facilityId: '123e4567-e89b-12d3-a456-426614174000',
      plateNumber: 'AA-12345',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a too-short plate number', () => {
    const result = walkInRegistrationSchema.safeParse({
      facilityId: '123e4567-e89b-12d3-a456-426614174000',
      plateNumber: 'A',
    });
    expect(result.success).toBe(false);
  });
});
