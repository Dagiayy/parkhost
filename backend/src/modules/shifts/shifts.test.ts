import { describe, it, expect } from 'vitest';
import { startShiftSchema, endShiftSchema } from './shifts.schemas';

describe('Shifts Module Schema & Business Rules Unit Tests', () => {
  describe('startShiftSchema', () => {
    it('should validate valid shift creation payload', () => {
      const valid = {
        facilityId: '11111111-2222-3333-4444-555555555555',
        openingCashBalance: 500,
      };

      const result = startShiftSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject negative opening cash', () => {
      const invalid = {
        facilityId: '11111111-2222-3333-4444-555555555555',
        openingCashBalance: -100,
      };

      const result = startShiftSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });

  describe('endShiftSchema', () => {
    it('should validate valid shift closure payload', () => {
      const valid = {
        closingCashBalance: 1200,
      };

      const result = endShiftSchema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    it('should reject negative closing cash', () => {
      const invalid = {
        closingCashBalance: -50,
      };

      const result = endShiftSchema.safeParse(invalid);
      expect(result.success).toBe(false);
    });
  });
});
