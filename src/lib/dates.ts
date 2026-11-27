const MONTHS: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

// "placed on Tue, 01 Sep'26, 9:03 AM" | "placed today, ..." | "placed yesterday, ..." -> YYYY-MM-DD
export function tryParsePlacedDate(placed?: string): string | null {
  const d = new Date();
  const fmt = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const text = (placed || '').toLowerCase();
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|t)/);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]) - 1;
    const day = Number(iso[3]);
    const date = new Date(year, month, day);
    if (date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) return fmt(date);
  }
  const m = text.match(/(\d{1,2})\s+([a-z]{3})[a-z]*'?\s*(\d{2,4})/);
  if (m && m[2] in MONTHS) {
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const day = Number(m[1]);
    const date = new Date(year, MONTHS[m[2]], day);
    if (date.getFullYear() === year && date.getMonth() === MONTHS[m[2]] && date.getDate() === day) return fmt(date);
  }
  if (text.includes('yesterday')) {
    d.setDate(d.getDate() - 1);
    return fmt(d);
  }
  if (text.includes('today')) return fmt(d);
  return null;
}

export function parsePlacedDate(placed?: string): string {
  return tryParsePlacedDate(placed) || (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  })();
}

export function tryParseStoredPlacedDate(placed?: string): string | null {
  if (/\b(today|yesterday)\b/i.test(placed || '')) return null;
  return tryParsePlacedDate(placed);
}
