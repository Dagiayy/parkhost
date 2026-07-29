/**
 * Minimal CSV serializer for report exports (Phase 12: "keep it simple, no need for a BI
 * tool yet") - no new dependency, since every export here is a flat array of plain
 * objects, not a spreadsheet with formatting/formulas/multiple sheets. Excel opens CSV
 * natively, so this satisfies "CSV/Excel export" without a binary .xlsx writer.
 */
function escapeCsvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = value instanceof Date ? value.toISOString() : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(rows: Record<string, unknown>[], columns?: string[]): string {
  if (rows.length === 0 && !columns) return '';
  const headers = columns ?? Object.keys(rows[0]);
  const lines = [headers.map(escapeCsvField).join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeCsvField(row[h])).join(','));
  }
  return lines.join('\r\n');
}
