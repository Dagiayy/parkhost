import { describe, expect, it } from 'vitest';
import { createFacilitySchema, operatingHoursSchema, searchFacilitiesQuerySchema } from './facilities.schemas';

describe('Facility Schema Validation', () => {
  it('should pass when reservableCapacity + walkinCapacity equals totalCapacity', () => {
    const validFacility = {
      name: 'Addis Mall Parking',
      address: 'Bole Road',
      city: 'Addis Ababa',
      latitude: 8.9806,
      longitude: 38.7578,
      totalCapacity: 100,
      reservableCapacity: 70,
      walkinCapacity: 30,
      pricePerHour: 25.5,
    };

    const result = createFacilitySchema.safeParse(validFacility);
    expect(result.success).toBe(true);
  });

  it('should fail when reservableCapacity + walkinCapacity does not equal totalCapacity', () => {
    const invalidFacility = {
      name: 'Invalid Parking',
      address: 'Kazanchis',
      city: 'Addis Ababa',
      latitude: 9.0105,
      longitude: 38.7612,
      totalCapacity: 100,
      reservableCapacity: 60,
      walkinCapacity: 30, // Sum is 90, not 100
      pricePerHour: 20.0,
    };

    const result = createFacilitySchema.safeParse(invalidFacility);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain(
        'reservableCapacity + walkinCapacity must equal totalCapacity',
      );
    }
  });
});

describe('Facility Search Query Validation', () => {
  it('should pass with lat and lng provided together', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ lat: '8.9806', lng: '38.7578' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.lat).toBe(8.9806);
      expect(result.data.radiusKm).toBe(5);
    }
  });

  it('should fail when only lat is provided', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ lat: '8.9806' });
    expect(result.success).toBe(false);
  });

  it('should fail when only lng is provided', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ lng: '38.7578' });
    expect(result.success).toBe(false);
  });

  it('should pass with just a free-text landmark/neighborhood query', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ q: 'Bole' });
    expect(result.success).toBe(true);
  });

  it('should pass with no filters at all', () => {
    const result = searchFacilitiesQuerySchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it('should reject a radius above the max', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ lat: 8.98, lng: 38.75, radiusKm: 500 });
    expect(result.success).toBe(false);
  });

  it('should treat the string "false" as a real false, not truthy', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ isCovered: 'false', openNow: 'false' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.isCovered).toBe(false);
      expect(result.data.openNow).toBe(false);
    }
  });

  it('should reject sort=nearest without lat/lng', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ sort: 'nearest' });
    expect(result.success).toBe(false);
  });

  it('should accept sort=nearest with lat/lng', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ sort: 'nearest', lat: 9.0, lng: 38.7 });
    expect(result.success).toBe(true);
  });

  it('should accept sort=price_asc, availability_desc, and the rating stub without location', () => {
    for (const sort of ['price_asc', 'availability_desc', 'rating']) {
      expect(searchFacilitiesQuerySchema.safeParse({ sort }).success).toBe(true);
    }
  });

  it('should reject minPrice greater than maxPrice', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ minPrice: 50, maxPrice: 10 });
    expect(result.success).toBe(false);
  });

  it('should reject an invalid vehicleType', () => {
    const result = searchFacilitiesQuerySchema.safeParse({ vehicleType: 'HELICOPTER' });
    expect(result.success).toBe(false);
  });
});

describe('Operating Hours Schema Validation', () => {
  it('should accept 24h, closed, and a specific window across different days', () => {
    const result = operatingHoursSchema.safeParse({
      monday: '24h',
      tuesday: 'closed',
      wednesday: { open: '06:00', close: '22:00' },
    });
    expect(result.success).toBe(true);
  });

  it('should accept an overnight-spanning window (close before open)', () => {
    const result = operatingHoursSchema.safeParse({ friday: { open: '20:00', close: '02:00' } });
    expect(result.success).toBe(true);
  });

  it('should reject a malformed time string', () => {
    const result = operatingHoursSchema.safeParse({ monday: { open: '6am', close: '22:00' } });
    expect(result.success).toBe(false);
  });

  it('should reject an unknown day key (typo protection)', () => {
    const result = operatingHoursSchema.safeParse({ Monday: '24h' });
    expect(result.success).toBe(false);
  });
});
