export interface ProductLine {
  source: 'Blinkit' | 'Fruits';
  name: string;
  pack: string;
  date: string; // YYYY-MM-DD
  qty: number;
  paid: number;
  mrp: number;
}

export interface Purchase {
  date: string;
  qty: number;
  paid: number;
  unit: number;
}

export interface ProductStat {
  key: string;
  name: string;
  pack: string;
  source: ProductLine['source'];
  qty: number;
  spend: number;
  saved: number; // MRP - paid
  orders: number; // distinct purchase dates
  avgUnit: number;
  firstUnit: number;
  lastUnit: number;
  priceChangePct: number | null; // first vs latest purchase unit price
  lastDate: string;
  monthly: Record<string, { qty: number; spend: number }>;
  purchases: Purchase[]; // grouped per date, oldest first
}

const MON: Record<string, string> = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };

/** "20-Nov-2026" | "2026-11-20" -> "2026-11-20" ('' if unknown) */
export function toIsoDate(date: string): string {
  const iso = (date || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const dmy = (date || '').match(/^(\d{1,2})[-\s/]([A-Za-z]{3})[a-z]*[-\s/](\d{4})/);
  if (dmy && MON[dmy[2].toLowerCase()]) return `${dmy[3]}-${MON[dmy[2].toLowerCase()]}-${dmy[1].padStart(2, '0')}`;
  return '';
}

export function fruitLinesFromLogs(
  logs: { date: string; items: { name: string; qty: number; unit: string; rate?: number; total?: number }[] }[]
): ProductLine[] {
  const out: ProductLine[] = [];
  logs.forEach(log => {
    const date = toIsoDate(log.date || '');
    if (!date) return;
    (log.items || []).forEach(i => {
      const qty = Number(i.qty) || 0;
      const paid = Number(i.total ?? qty * (Number(i.rate) || 0)) || 0;
      if (!i.name || !qty || !paid) return;
      out.push({ source: 'Fruits', name: i.name.trim(), pack: i.unit || 'Kg', date, qty, paid, mrp: paid });
    });
  });
  return out;
}

export function buildProductStats(lines: ProductLine[]): ProductStat[] {
  const groups = new Map<string, ProductLine[]>();
  lines.forEach(l => {
    const key = `${l.source}|${l.name}|${l.pack}`.toLowerCase();
    groups.set(key, [...(groups.get(key) || []), l]);
  });

  const stats: ProductStat[] = [];
  groups.forEach((ls, key) => {
    const byDate = new Map<string, Purchase>();
    ls.forEach(l => {
      const p = byDate.get(l.date) || { date: l.date, qty: 0, paid: 0, unit: 0 };
      p.qty += l.qty;
      p.paid += l.paid;
      byDate.set(l.date, p);
    });
    const purchases = [...byDate.values()]
      .map(p => ({ ...p, unit: p.qty ? p.paid / p.qty : 0 }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const monthly: ProductStat['monthly'] = {};
    ls.forEach(l => {
      const m = l.date.slice(0, 7);
      monthly[m] = { qty: (monthly[m]?.qty || 0) + l.qty, spend: (monthly[m]?.spend || 0) + l.paid };
    });

    const qty = ls.reduce((s, l) => s + l.qty, 0);
    const spend = ls.reduce((s, l) => s + l.paid, 0);
    const first = purchases[0];
    const last = purchases[purchases.length - 1];

    stats.push({
      key,
      name: ls[0].name,
      pack: ls[0].pack,
      source: ls[0].source,
      qty,
      spend,
      saved: Math.max(0, ls.reduce((s, l) => s + (l.mrp - l.paid), 0)),
      orders: purchases.length,
      avgUnit: qty ? spend / qty : 0,
      firstUnit: first.unit,
      lastUnit: last.unit,
      priceChangePct: purchases.length >= 2 && first.unit > 0 ? ((last.unit - first.unit) / first.unit) * 100 : null,
      lastDate: last.date,
      monthly,
      purchases,
    });
  });

  return stats.sort((a, b) => b.spend - a.spend);
}
