const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/**
 * Spend and order count for every day from the 1st of the first order's month to the end of
 * the last order's month, stopping at today (or at the last order, if that is later).
 */
export function dailySpend(entries: { date: string; amount: number }[], now = new Date()) {
  const dated = entries.filter(e => /^\d{4}-\d{2}-\d{2}$/.test(e.date));
  if (!dated.length) return [];

  const byDay = new Map<string, { total: number; count: number }>();
  dated.forEach(e => {
    const day = byDay.get(e.date) ?? { total: 0, count: 0 };
    byDay.set(e.date, { total: day.total + e.amount, count: day.count + 1 });
  });

  const keys = Array.from(byDay.keys()).sort();
  const first = parse(keys[0]);
  const last = parse(keys[keys.length - 1]);
  const monthEnd = new Date(last.getFullYear(), last.getMonth() + 1, 0);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(Math.max(last.getTime(), Math.min(monthEnd.getTime(), today.getTime())));

  const days: { date: string; label: string; fullDate: string; total: number; count: number }[] = [];
  for (let d = new Date(first.getFullYear(), first.getMonth(), 1); d <= end; d.setDate(d.getDate() + 1)) {
    const date = d.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
    days.push({
      date,
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      fullDate: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
      ...(byDay.get(date) ?? { total: 0, count: 0 }),
    });
  }
  return days;
}
