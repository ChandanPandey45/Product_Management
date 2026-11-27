export const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export const inrCompact = (n: number) =>
  n >= 100000
    ? `₹${(n / 100000).toFixed(n >= 1000000 ? 0 : 1)}L`
    : n >= 1000
      ? `₹${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`
      : `₹${Math.round(n)}`;

export function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-IN', { month: 'short', year: '2-digit' });
}

/** Last `count` calendar months (oldest first) with total EXPENSE amount per month. */
export function monthlySpend(transactions: { type: string; date: string; amount: number }[], count = 6) {
  const now = new Date();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  const totals = new Map(keys.map(k => [k, 0]));
  transactions.forEach(t => {
    if (t.type !== 'EXPENSE') return;
    const k = (t.date || '').slice(0, 7);
    if (totals.has(k)) totals.set(k, (totals.get(k) || 0) + t.amount);
  });
  return keys.map(k => ({ key: k, label: monthLabel(k), total: totals.get(k) || 0 }));
}
