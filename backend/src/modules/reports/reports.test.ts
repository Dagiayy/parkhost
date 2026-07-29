import { describe, it, expect } from 'vitest';
import { reportQuerySchema, shiftReportQuerySchema, reconciliationQuerySchema } from './reports.schemas';
import { toCsv } from '../../lib/csv';

describe('reportQuerySchema', () => {
  it('defaults format to json and accepts an empty query', () => {
    const result = reportQuerySchema.parse({});
    expect(result.format).toBe('json');
    expect(result.startDate).toBeUndefined();
  });

  it('coerces startDate/endDate and accepts a facilityId filter', () => {
    const result = reportQuerySchema.parse({
      startDate: '2026-07-01',
      endDate: '2026-07-28',
      facilityId: '123e4567-e89b-12d3-a456-426614174000',
      format: 'csv',
    });
    expect(result.startDate).toBeInstanceOf(Date);
    expect(result.format).toBe('csv');
  });

  it('rejects an invalid facilityId', () => {
    expect(reportQuerySchema.safeParse({ facilityId: 'not-a-uuid' }).success).toBe(false);
  });
});

describe('shiftReportQuerySchema / reconciliationQuerySchema', () => {
  it('accept an optional date and format', () => {
    expect(shiftReportQuerySchema.safeParse({}).success).toBe(true);
    expect(reconciliationQuerySchema.safeParse({ date: '2026-07-28', format: 'csv' }).success).toBe(true);
  });
});

describe('toCsv', () => {
  it('serializes rows with a header row derived from the first object', () => {
    const csv = toCsv([{ a: 1, b: 'x' }, { a: 2, b: 'y' }]);
    expect(csv).toBe('a,b\r\n1,x\r\n2,y');
  });

  it('quotes and escapes fields containing commas, quotes, or newlines', () => {
    const csv = toCsv([{ name: 'Addis "Downtown", Lot', notes: 'line1\nline2' }]);
    expect(csv).toContain('"Addis ""Downtown"", Lot"');
    expect(csv).toContain('"line1\nline2"');
  });

  it('renders null/undefined as an empty field', () => {
    const csv = toCsv([{ a: null, b: undefined }]);
    expect(csv).toBe('a,b\r\n,');
  });

  it('returns an empty string for no rows and no explicit columns', () => {
    expect(toCsv([])).toBe('');
  });
});
