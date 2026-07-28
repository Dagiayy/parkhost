import { describe, it, expect } from 'vitest';
import { checkInByCodeSchema, checkInByPlateSchema, walkInRegistrationSchema, checkOutSessionSchema } from './sessions.schemas';

const FACILITY_ID = '123e4567-e89b-12d3-a456-426614174000';

describe('checkInByCodeSchema', () => {
  it('accepts a bare code (QR payload or numeric code) with a facilityId', () => {
    expect(checkInByCodeSchema.safeParse({ code: '482913', facilityId: FACILITY_ID }).success).toBe(true);
    expect(
      checkInByCodeSchema.safeParse({ code: 'PARKSPOT:BK-20260728-AB12:driverid:deadbeef', facilityId: FACILITY_ID }).success,
    ).toBe(true);
  });

  it('requires facilityId - a code alone is not enough to validate "for that facility"', () => {
    expect(checkInByCodeSchema.safeParse({ code: '482913' }).success).toBe(false);
  });

  it('accepts optional entryPhoto and damageNotes', () => {
    const result = checkInByCodeSchema.safeParse({
      code: '482913',
      facilityId: FACILITY_ID,
      entryPhoto: 'https://cdn.example.com/photo.jpg',
      damageNotes: 'Small scratch on rear bumper, pre-existing',
    });
    expect(result.success).toBe(true);
  });

  it('rejects a code that is too short', () => {
    expect(checkInByCodeSchema.safeParse({ code: '12', facilityId: FACILITY_ID }).success).toBe(false);
  });

  it('rejects a non-URL entryPhoto', () => {
    expect(checkInByCodeSchema.safeParse({ code: '482913', facilityId: FACILITY_ID, entryPhoto: 'not-a-url' }).success).toBe(false);
  });
});

describe('checkInByPlateSchema', () => {
  it('requires facilityId and plateNumber', () => {
    expect(checkInByPlateSchema.safeParse({ facilityId: FACILITY_ID, plateNumber: 'AA-12345' }).success).toBe(true);
    expect(checkInByPlateSchema.safeParse({ plateNumber: 'AA-12345' }).success).toBe(false);
    expect(checkInByPlateSchema.safeParse({ facilityId: FACILITY_ID }).success).toBe(false);
  });
});

describe('walkInRegistrationSchema', () => {
  it('requires facilityId and plateNumber, no bookingId concept at all', () => {
    const result = walkInRegistrationSchema.safeParse({ facilityId: FACILITY_ID, plateNumber: 'AA-12345' });
    expect(result.success).toBe(true);
  });

  it('rejects a too-short plate number', () => {
    const result = walkInRegistrationSchema.safeParse({ facilityId: FACILITY_ID, plateNumber: 'A' });
    expect(result.success).toBe(false);
  });
});

describe('checkOutSessionSchema', () => {
  it('accepts an empty body (damageNotes is optional)', () => {
    expect(checkOutSessionSchema.safeParse({}).success).toBe(true);
  });

  it('accepts an updated damageNotes', () => {
    expect(checkOutSessionSchema.safeParse({ damageNotes: 'New scuff found on exit, not present at entry' }).success).toBe(true);
  });
});
