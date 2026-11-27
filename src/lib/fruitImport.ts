import * as XLSX from 'xlsx';

export interface FruitImportItem {
  name: string;
  qty: number;
  unit: string;
  rate: number;
  total: number;
}

export interface FruitImportDay {
  date: string;
  dayOfWeek: string;
  dayTotal: number;
  paymentStatus: 'PAID' | 'PENDING';
  items: FruitImportItem[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function excelSerialDate(value: number): Date | null {
  const parsed = XLSX.SSF.parse_date_code(value);
  if (!parsed || parsed.y < 1900 || parsed.y > 9999) return null;
  const date = new Date(parsed.y, parsed.m - 1, parsed.d);
  return date.getFullYear() === parsed.y && date.getMonth() === parsed.m - 1 && date.getDate() === parsed.d
    ? date : null;
}

export function normalizeFruitDate(value: string): string | null {
  const text = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  const named = /^(\d{1,2})[-/ ]([a-z]{3,9})[-/ ](\d{4})$/i.exec(text);
  const numeric = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(text);
  const year = Number(iso?.[1] || named?.[3] || numeric?.[3]);
  const month = iso ? Number(iso[2]) : named ? MONTHS.findIndex(m => m.toLowerCase() === named[2].slice(0, 3).toLowerCase()) + 1 : Number(numeric?.[2]);
  const day = Number(iso?.[3] || named?.[1] || numeric?.[1]);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return `${String(day).padStart(2, '0')}-${MONTHS[month - 1]}-${year}`;
}

/** Ledger dates must be YYYY-MM-DD to filter and sort; fruit entries were saved as 28-Oct-2026. */
export function toIsoDate(value: string): string {
  const named = normalizeFruitDate(value);
  if (!named) return value;
  const [day, month, year] = named.split('-');
  return `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}-${day}`;
}

export function fruitItemsKey(items: FruitImportItem[]): string {
  return JSON.stringify(items.map(item =>
    JSON.stringify([item.name.trim(), item.qty, item.unit.trim(), item.rate, item.total])
  ).sort());
}

export function prepareFruitImport(value: unknown): FruitImportDay[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error('No fruit purchase dates were supplied.');
  const dates = new Set<string>();
  return value.map((entry: unknown) => {
    if (!entry || typeof entry !== 'object') throw new Error('Invalid fruit purchase entry.');
    const row = entry as Record<string, unknown>;
    const date = typeof row.date === 'string' ? normalizeFruitDate(row.date) : null;
    if (!date) throw new Error('A fruit purchase has an invalid date.');
    if (dates.has(date)) throw new Error(`The import contains more than one entry for ${date}.`);
    dates.add(date);
    if (!Array.isArray(row.items) || row.items.length === 0) throw new Error(`No items supplied for ${date}.`);
    const items: FruitImportItem[] = row.items.map((value: unknown) => {
      if (!value || typeof value !== 'object') throw new Error(`Invalid item for ${date}.`);
      const item = value as Record<string, unknown>;
      if (typeof item.name !== 'string' || !item.name.trim() || typeof item.unit !== 'string' || !item.unit.trim() ||
          typeof item.qty !== 'number' || !Number.isFinite(item.qty) || item.qty <= 0 ||
          typeof item.rate !== 'number' || !Number.isFinite(item.rate) || item.rate < 0 ||
          typeof item.total !== 'number' || !Number.isFinite(item.total) || item.total < 0) {
        throw new Error(`Invalid item for ${date}.`);
      }
      return { name: item.name.trim(), qty: item.qty, unit: item.unit.trim(), rate: item.rate, total: item.total };
    });
    if (row.paymentStatus !== 'PAID' && row.paymentStatus !== 'PENDING') throw new Error(`Invalid payment status for ${date}.`);
    if (typeof row.dayOfWeek !== 'string') throw new Error(`Invalid day of week for ${date}.`);
    return {
      date,
      dayOfWeek: row.dayOfWeek,
      dayTotal: items.reduce((sum, item) => sum + item.total, 0),
      paymentStatus: row.paymentStatus,
      items,
    };
  });
}

export function planFruitImport<T extends { date: string; items: FruitImportItem[] }>(
  incoming: FruitImportDay[], existing: T[]
): { newDays: FruitImportDay[]; matched: T[] } {
  const byDate = new Map<string, T[]>();
  for (const log of existing) {
    const date = normalizeFruitDate(log.date);
    if (!date) continue;
    const logs = byDate.get(date) || [];
    logs.push(log);
    byDate.set(date, logs);
  }
  const newDays: FruitImportDay[] = [];
  const matched: T[] = [];
  for (const day of incoming) {
    const saved = byDate.get(day.date) || [];
    if (!saved.length) {
      newDays.push(day);
      continue;
    }
    const same = saved.filter(log => fruitItemsKey(log.items) === fruitItemsKey(day.items));
    if (same.length !== saved.length) {
      throw new Error(`Existing fruit entries for ${day.date} differ from the spreadsheet. Nothing was imported.`);
    }
    matched.push(...same);
  }
  return { newDays, matched };
}
