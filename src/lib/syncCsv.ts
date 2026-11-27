import { parseCsv } from '@/lib/csv';

/** Adds the orders the local CSV does not have yet. Rows already in it are kept as they are. */
export function mergeSyncCsv(
  existing: string | null,
  fresh: string,
  key: string,
  requiredColumns: string[],
  dateOf: (row: Record<string, string>) => string | null,
  from: string,
  to: string,
) {
  const headers = fresh.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0].split(',').map(h => h.trim());
  if ([key, ...requiredColumns].some(column => !headers.includes(column))) {
    throw new Error('Sync output is missing required columns.');
  }
  const incoming = parseCsv(fresh);
  const old = existing ? parseCsv(existing) : [];
  const incomingIds = new Set<string>();
  for (const row of incoming) {
    const date = dateOf(row);
    if (!row[key] || !date || (from && date < from) || (to && date > to) || incomingIds.has(row[key])) {
      throw new Error('Sync output contains an invalid, duplicate, or out-of-range order.');
    }
    incomingIds.add(row[key]);
  }
  // The one exception: an old row without a usable date (e.g. "placed today" from an old
  // sync) is taken from the fresh data when the same order was read again.
  const retained = old.filter(row => dateOf(row) || !incomingIds.has(row[key]));
  const retainedIds = new Set(retained.map(row => row[key]));
  const added = incoming.filter(row => !retainedIds.has(row[key]));
  // Keep any column only the old file has.
  Object.keys(old[0] || {}).forEach(h => { if (!headers.includes(h)) headers.push(h); });
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  return [headers.map(quote).join(','), ...[...retained, ...added].map(row =>
    headers.map(header => quote(row[header] || '')).join(',')
  )].join('\n') + '\n';
}

export function validateSyncRange(body: unknown): { from: string; to: string } {
  if (!body || typeof body !== 'object') throw new Error('A sync date range is required.');
  const range = body as { from?: unknown; to?: unknown };
  const valid = (value: unknown): value is string => {
    if (value === '') return true;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  };
  if (!valid(range.from) || !valid(range.to) || (range.from && range.to && range.from > range.to)) {
    throw new Error('Invalid sync date range.');
  }
  // Both syncs only cover June 2026 up to today. Empty or earlier/later values are clamped.
  const today = todayInIndia();
  const from = !range.from || range.from < SYNC_START_DATE ? SYNC_START_DATE : range.from;
  const to = !range.to || range.to > today ? today : range.to;
  if (from > to) throw new Error('Invalid sync date range.');
  return { from, to };
}

/** Earliest date either sync (Blinkit, Amazon) will ever fetch. */
export const SYNC_START_DATE = '2026-06-01';

/** Today's date in India. Servers such as Vercel run in UTC, which lags IST until 5:30 AM. */
export function todayInIndia(now = new Date()) {
  return new Date(now.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
}

export function localIsoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
