import { describe, it, expect } from 'vitest';
import { createParkingSpaceSchema, updateParkingSpaceSchema } from './parking-spaces.schemas';

describe('Parking Spaces Schema & Status Validation Unit Tests', () => {
  describe('createParkingSpaceSchema', () => {
    it('should validate valid space creation payload', () => {
      const payload = {
        spaceNumber: 'Bay #101',
        zone: 'Zone A',
        floor: 'Ground Floor',
        category: 'STANDARD',
        isCovered: true,
      };

      const result = createParkingSpaceSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });

    it('should reject empty space number', () => {
      const payload = {
        spaceNumber: '',
        category: 'STANDARD',
      };

      const result = createParkingSpaceSchema.safeParse(payload);
      expect(result.success).toBe(false);
    });
  });

  describe('updateParkingSpaceSchema', () => {
    it('should validate valid status transition', () => {
      const payload = {
        status: 'OCCUPIED',
      };

      const result = updateParkingSpaceSchema.safeParse(payload);
      expect(result.success).toBe(true);
    });
  });
});
