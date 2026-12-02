const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
