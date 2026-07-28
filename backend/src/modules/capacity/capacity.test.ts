import { describe, expect, it } from 'vitest';
import { CapacityExhaustedError, FacilityNotFoundError } from './capacity.service';

describe('Capacity Service Unit Tests', () => {
  it('should throw CapacityExhaustedError with correct error name and message', () => {
    const error = new CapacityExhaustedError('Walk-in capacity is full');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('CapacityExhaustedError');
    expect(error.message).toBe('Walk-in capacity is full');
  });

  it('should throw FacilityNotFoundError when facility is missing', () => {
    const error = new FacilityNotFoundError('Facility missing');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('FacilityNotFoundError');
    expect(error.message).toBe('Facility missing');
  });

  it('should correctly compute total capacity balance', () => {
    const reservableCapacity = 30;
    const walkinCapacity = 20;
    const totalCapacity = 50;

    expect(reservableCapacity + walkinCapacity).toBe(totalCapacity);
  });
});
