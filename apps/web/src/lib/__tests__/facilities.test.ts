import { describe, it, expect } from 'vitest';

describe('Web App Facilities & Business Rules Unit Tests', () => {
  it('should compute reservable and walk-in capacity correctly under Business Rule #2', () => {
    const totalCapacity = 100;
    const reservableCapacity = 40;
    const walkinCapacity = 60;
    const reservableOccupied = 12;
    const walkinOccupied = 25;

    // Rule #2: Walk-in capacity MUST remain distinct from reservable capacity
    const availableReservable = reservableCapacity - reservableOccupied;
    const availableWalkin = walkinCapacity - walkinOccupied;
    const totalAvailable = availableReservable + availableWalkin;

    expect(availableReservable).toBe(28);
    expect(availableWalkin).toBe(35);
    expect(totalAvailable).toBe(63);
    expect(reservableCapacity + walkinCapacity).toBe(totalCapacity);
  });

  it('should calculate occupancy percentage and status color badge', () => {
    const calcOccupancy = (occupied: number, total: number) => Math.round((occupied / total) * 100);

    const getOccupancyColor = (percentage: number) => {
      if (percentage <= 33) return 'green';
      if (percentage <= 66) return 'yellow';
      return 'red';
    };

    expect(calcOccupancy(20, 100)).toBe(20);
    expect(getOccupancyColor(20)).toBe('green');

    expect(calcOccupancy(50, 100)).toBe(50);
    expect(getOccupancyColor(50)).toBe('yellow');

    expect(calcOccupancy(85, 100)).toBe(85);
    expect(getOccupancyColor(85)).toBe('red');
  });
});
