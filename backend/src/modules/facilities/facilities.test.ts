import { describe, expect, it } from 'vitest';
import { createFacilitySchema } from './facilities.schemas';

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
