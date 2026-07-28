import { describe, expect, it } from 'vitest';
import { createVehicleSchema, updateVehicleSchema } from './vehicles.schemas';

describe('Vehicle Schema Validation', () => {
  it('should pass and normalize a valid vehicle', () => {
    const result = createVehicleSchema.safeParse({
      plateNumber: ' aa-12345 ',
      vehicleType: 'SEDAN',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.plateNumber).toBe('AA-12345');
      expect(result.data.isDefault).toBe(false);
    }
  });

  it('should reject an unknown vehicle type', () => {
    const result = createVehicleSchema.safeParse({
      plateNumber: 'AA-12345',
      vehicleType: 'TRUCK',
    });

    expect(result.success).toBe(false);
  });

  it('should reject an empty plate number', () => {
    const result = createVehicleSchema.safeParse({
      plateNumber: '   ',
      vehicleType: 'MOTORCYCLE',
    });

    expect(result.success).toBe(false);
  });

  it('should allow a partial update with just the vehicle type', () => {
    const result = updateVehicleSchema.safeParse({ vehicleType: 'SUV' });
    expect(result.success).toBe(true);
  });
});
