import type { TransactionType } from '@/data/khataData';
import { isFunFriday } from '@/lib/funfriday/planner';

const pad = (n: number) => String(n).padStart(2, '0');
const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

const sumExpenses = (txs: TransactionType[], match: (date: string) => boolean) =>
  txs.reduce((s, t) => (t.type === 'EXPENSE' && match(t.date || '') ? s + t.amount : s), 0);

export type PeriodKey = 'month' | '3m' | '6m' | '1y' | 'all';

export const PERIODS: { key: PeriodKey; label: string; months: number | null }[] = [
  { key: 'month', label: 'This month', months: 1 },
  { key: '3m', label: '3 months', months: 3 },
  { key: '6m', label: '6 months', months: 6 },
  { key: '1y', label: '1 year', months: 12 },
  { key: 'all', label: 'All time', months: null },
];

const monthName = (d: Date) => d.toLocaleString('en-IN', { month: 'short', year: 'numeric' });

/**
 * Everything the dashboard needs for one period. A period is whole calendar months ending
 * today, and is compared with the equally long period before it, cut off at the same day so
 * that a month in progress is not measured against a full one.
 */
export function periodSummary(txs: TransactionType[], key: PeriodKey, now = new Date()) {
  const fixed = PERIODS.find(p => p.key === key)!.months;
  const current = monthKey(now);
  const today = `${current}-${pad(now.getDate())}`;
  const monthStart = (back: number) => new Date(now.getFullYear(), now.getMonth() - back, 1);

  // "All time" covers every entry, starting from the month of the oldest one.
  const oldest = txs.map(t => t.date || '').filter(Boolean).sort()[0];
  const months = fixed ?? (oldest
    ? Math.max(1, (now.getFullYear() - Number(oldest.slice(0, 4))) * 12 + now.getMonth() + 2 - Number(oldest.slice(5, 7)))
    : 1);

  const first = monthStart(months - 1);
  const start = `${monthKey(first)}-01`;
  const inPeriod = fixed === null
    ? txs
    : txs.filter(t => (t.date || '') >= start && t.date <= today);

  const spend = sumExpenses(inPeriod, () => true);
  const count = inPeriod.filter(t => t.type === 'EXPENSE').length;
  const pending = inPeriod.filter(t => t.type === 'EXPENSE' && t.status !== 'PAID');
  const pendingAmount = pending.reduce((s, t) => s + Math.max(0, t.amount - (t.paidAmount || 0)), 0);

  let previous: { spend: number; label: string } | null = null;
  // No comparison when the records do not reach back to the start of the earlier period.
  if (fixed !== null && oldest && oldest.slice(0, 7) <= monthKey(monthStart(2 * months - 1))) {
    const prevFirst = monthStart(2 * months - 1);
    const prevLast = monthStart(months);
    // On the last day of a month, count the whole of the earlier month even if it is longer.
    const isMonthEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getDate() === 1;
    const from = `${monthKey(prevFirst)}-01`;
    const to = `${monthKey(prevLast)}-${isMonthEnd ? '31' : pad(now.getDate())}`;
    previous = {
      spend: sumExpenses(txs, d => d >= from && d <= to),
      label: months === 1 ? `by this day in ${monthName(prevLast)}` : `in the ${months} months before`,
    };
  }

  // Chart points: one per day for the current month, otherwise one per month.
  const daily = key === 'month';
  const points = daily
    ? Array.from({ length: now.getDate() }, (_, i) => {
        const date = `${current}-${pad(i + 1)}`;
        return {
          label: `${i + 1} ${now.toLocaleString('en-IN', { month: 'short' })}`,
          total: sumExpenses(inPeriod, d => d === date),
        };
      })
    : Array.from({ length: months }, (_, i) => {
        const d = monthStart(months - 1 - i);
        const k = monthKey(d);
        return {
          label: d.toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
          total: sumExpenses(inPeriod, x => x.startsWith(k)),
        };
      });

  return {
    key,
    months,
    transactions: inPeriod,
    spend,
    count,
    pendingCount: pending.length,
    pendingAmount,
    previous,
    changePct: previous && previous.spend > 0 ? ((spend - previous.spend) / previous.spend) * 100 : null,
    daily,
    points,
    title: daily
      ? now.toLocaleString('en-IN', { month: 'long', year: 'numeric' })
      : fixed === null
        ? 'all time'
        : `${monthName(first)} – ${monthName(now)}`,
  };
}

export type PeriodSummary = ReturnType<typeof periodSummary>;

export type SourceKey = 'blinkit' | 'amazon' | 'fruits' | 'gyan' | 'funfriday' | 'other';

// Each source keeps its chart colour slot; do not reassign them.
export const SOURCES: { key: SourceKey; label: string; href: string; color: string }[] = [
  { key: 'blinkit', label: 'Blinkit', href: '/blinkit', color: 'var(--series-1)' },
  { key: 'amazon', label: 'Amazon', href: '/amazon', color: 'var(--series-2)' },
  { key: 'fruits', label: 'Fruits', href: '/fruits', color: 'var(--series-3)' },
  { key: 'gyan', label: 'Gyan Fresh', href: '/gyan', color: 'var(--series-5)' },
  { key: 'funfriday', label: 'Fun Friday', href: '/fun-friday', color: 'var(--series-8)' },
  { key: 'other', label: 'Other', href: '/expenses', color: 'var(--series-4)' },
];

export function sourceOf(t: TransactionType): SourceKey {
  if (isFunFriday(t)) return 'funfriday'; // first: it may have been ordered through any vendor
  const text = `${t.title} ${t.vendorName}`.toLowerCase();
  if (text.includes('blinkit')) return 'blinkit';
  if (text.includes('amazon')) return 'amazon';
  if (text.includes('gyan fresh')) return 'gyan'; // before fruits: dairy items can name a fruit
  if (text.includes('fruit')) return 'fruits';
  return 'other';
}

/** Expense total and entry count per source. */
export function spendBySource(txs: TransactionType[]) {
  const rows = SOURCES.map(s => ({ ...s, total: 0, count: 0 }));
  txs.forEach(t => {
    if (t.type !== 'EXPENSE') return;
    const row = rows.find(r => r.key === sourceOf(t))!;
    row.total += t.amount;
    row.count += 1;
  });
  return rows;
}
