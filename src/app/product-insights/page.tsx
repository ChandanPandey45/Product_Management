'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Minus, PackageSearch, Search } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchJsonWithRetry } from '@/lib/fetchWithRetry';
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { inr, inrCompact, monthLabel } from '@/components/charts/chart-utils';
import { lastMonths } from '@/lib/consumption';
import { buildProductStats, fruitLinesFromLogs, type ProductLine, type ProductStat } from '@/lib/products';

const axisTick = { fill: 'var(--chart-axis)', fontSize: 11 };

function PriceChange({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted-foreground">–</span>;
  const flat = Math.abs(value) < 0.5;
  const up = value > 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone = flat ? 'text-muted-foreground' : up ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400';
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-extrabold ${tone}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {flat ? 'flat' : `${up ? '+' : ''}${value.toFixed(0)}%`}
    </span>
  );
}

function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const w = 72, h = 24;
  const pts = values.map((v, i) => `${(i / Math.max(values.length - 1, 1)) * w},${h - 3 - (v / max) * (h - 6)}`).join(' ');
  return (
    <svg width={w} height={h} role="img" aria-label="Monthly spend trend" className="overflow-visible">
      <polyline points={pts} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Tip({ active, payload, label, fmt }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-xl text-xs space-y-0.5">
      <p className="font-bold text-muted-foreground">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} className="money text-sm text-foreground">{fmt(Number(p.value))}</p>
      ))}
    </div>
  );
}

export default function ProductInsightsPage() {
  const [lines, setLines] = useState<ProductLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState('ALL');
  const [period, setPeriod] = useState('ALL');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('spend');
  const [selected, setSelected] = useState<ProductStat | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    (async () => {
      const all: ProductLine[] = [];
      try {
        const d = await fetchJsonWithRetry('/api/blinkit/lines', { signal });
        (d.lines || []).forEach((l: any) =>
          all.push({ source: 'Blinkit', name: l.name, pack: l.pack, date: l.date, qty: l.qty, paid: l.paid, mrp: l.mrp })
        );
      } catch { /* no Blinkit data */ }
      try {
        const local = localStorage.getItem('tranzita_fruit_logs_v5');
        let logs = local ? JSON.parse(local) : [];
        if (!logs.length) {
          const d = await fetchJsonWithRetry('/api/fruits', { signal });
          if (Array.isArray(d.data)) logs = d.data;
        }
        all.push(...fruitLinesFromLogs(logs));
      } catch { /* no fruit data */ }
      if (signal.aborted) return;
      setLines(all);
      setLoading(false);
    })();
    return () => controller.abort();
  }, []);

  const filteredLines = useMemo(() => {
    const cutoff = period === 'ALL' ? '' : `${lastMonths(Number(period))[0]}-01`;
    return lines.filter(l => (source === 'ALL' || l.source === source) && (!cutoff || l.date >= cutoff));
  }, [lines, source, period]);

  const stats = useMemo(() => buildProductStats(filteredLines), [filteredLines]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = stats.filter(s => !q || s.name.toLowerCase().includes(q));
    const by: Record<string, (a: ProductStat, b: ProductStat) => number> = {
      spend: (a, b) => b.spend - a.spend,
      qty: (a, b) => b.qty - a.qty,
      price: (a, b) => (b.priceChangePct ?? -999) - (a.priceChangePct ?? -999),
      recent: (a, b) => b.lastDate.localeCompare(a.lastDate),
    };
    return [...list].sort(by[sort]);
  }, [stats, query, sort]);

  const months = useMemo(() => lastMonths(6), []);
  const totalSpend = stats.reduce((s, p) => s + p.spend, 0);
  const totalSaved = stats.reduce((s, p) => s + p.saved, 0);
  const risers = useMemo(
    () => stats.filter(s => (s.priceChangePct ?? 0) >= 1).sort((a, b) => (b.priceChangePct ?? 0) - (a.priceChangePct ?? 0)).slice(0, 6),
    [stats]
  );
  const top = stats.slice(0, 8).map(s => ({ name: s.pack ? `${s.name} · ${s.pack}` : s.name, spend: s.spend }));

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/analytics" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Insights
              </Link>
              <span>/</span>
              <span className="text-foreground">Products</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Product-wise Insights</h1>
            <p className="section-sub mt-1">What you buy, how much it costs, and which prices are rising. Click a product for its full history.</p>
          </div>
        </div>

        {/* Filters */}
        <Card className="p-4 border-border">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search product…" className="pl-9" aria-label="Search product" />
            </div>
            <Select ariaLabel="Source" value={source} onValueChange={setSource} options={[
              { value: 'ALL', label: 'All sources' }, { value: 'Blinkit', label: 'Blinkit' }, { value: 'Fruits', label: 'Fruit register' },
            ]} />
            <Select ariaLabel="Period" value={period} onValueChange={setPeriod} options={[
              { value: 'ALL', label: 'All time' }, { value: '1', label: 'This month' }, { value: '3', label: 'Last 3 months' }, { value: '6', label: 'Last 6 months' },
            ]} />
          </div>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {loading ? [0, 1, 2, 3].map(i => <Skeleton key={i} className="h-[96px]" />) : (
            <>
              <Card className="p-5 border-border"><p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Products</p><p className="money text-2xl font-black mt-1">{stats.length}</p></Card>
              <Card className="p-5 border-border"><p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Product spend</p><p className="money text-2xl font-black mt-1">{inr(totalSpend)}</p></Card>
              <Card className="p-5 border-border"><p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Saved via discounts</p><p className="money text-2xl font-black mt-1 text-emerald-600 dark:text-emerald-400">{inr(totalSaved)}</p></Card>
              <Card className="p-5 border-border"><p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Prices rising</p><p className="money text-2xl font-black mt-1 text-rose-600 dark:text-rose-400">{risers.length}</p></Card>
            </>
          )}
        </div>

        {/* Top products + price risers */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6 space-y-4 border-border lg:col-span-2">
            <div><h2 className="section-title">Where the money goes</h2><p className="section-sub mt-0.5">Top 8 products by spend</p></div>
            {loading ? <Skeleton className="h-[280px]" /> : top.length === 0 ? (
              <p className="py-20 text-center text-xs text-muted-foreground">No product data yet. Run a Blinkit sync or log fruit purchases.</p>
            ) : (
              <div style={{ height: 280 }} role="img" aria-label="Top products by spend">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={top} layout="vertical" margin={{ top: 4, right: 60, left: 0, bottom: 0 }} barCategoryGap={8}>
                    <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="name" width={190} tickLine={false} axisLine={false} tick={axisTick} />
                    <Tooltip content={<Tip fmt={inr} />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
                    <Bar dataKey="spend" radius={[0, 4, 4, 0]} maxBarSize={18}>
                      {top.map(t => <Cell key={t.name} fill="var(--series-1)" />)}
                      <LabelList dataKey="spend" position="right" formatter={(v: any) => inrCompact(Number(v))} style={{ fill: 'hsl(var(--foreground))', fontSize: 11, fontWeight: 700 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4 border-border">
            <div><h2 className="section-title">Price increases</h2><p className="section-sub mt-0.5">Unit price: first purchase vs latest</p></div>
            {loading ? <Skeleton className="h-40" /> : risers.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">No product has gone up in price. 🎉</p>
            ) : (
              <ul className="space-y-2.5">
                {risers.map(r => (
                  <li key={r.key}>
                    <button onClick={() => setSelected(r)} className="w-full flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3 text-left hover:bg-muted/40 transition-colors">
                      <span className="min-w-0">
                        <span className="block text-xs font-bold text-foreground truncate">{r.name}</span>
                        <span className="block text-[11px] text-muted-foreground money">{inr(r.firstUnit)} → {inr(r.lastUnit)} {r.pack && `/ ${r.pack}`}</span>
                      </span>
                      <PriceChange value={r.priceChangePct} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* Table */}
        <Card className="p-6 space-y-4 border-border">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="section-title">All products ({shown.length})</h2>
            <Select ariaLabel="Sort" value={sort} onValueChange={setSort} className="w-full sm:w-52" options={[
              { value: 'spend', label: 'Sort: highest spend' }, { value: 'qty', label: 'Sort: most quantity' },
              { value: 'price', label: 'Sort: biggest price rise' }, { value: 'recent', label: 'Sort: recently bought' },
            ]} />
          </div>
          {loading ? <Skeleton className="h-48" /> : shown.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <PackageSearch className="w-8 h-8 text-muted-foreground mb-2" />
              <p className="text-sm font-bold">No products match</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="table-th">Product</th>
                    <th className="table-th text-right">Qty</th>
                    <th className="table-th text-right">Spend</th>
                    <th className="table-th text-right">Avg unit price</th>
                    <th className="table-th text-right">Price change</th>
                    <th className="table-th">Trend</th>
                    <th className="table-th">Last bought</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map(s => (
                    <tr key={s.key} className="table-row cursor-pointer" onClick={() => setSelected(s)}>
                      <td className="table-td">
                        <button className="text-left font-semibold hover:text-primary focus:outline-none focus-visible:underline" onClick={e => { e.stopPropagation(); setSelected(s); }}>
                          {s.name}
                        </button>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          {s.pack && <span className="text-[11px] text-muted-foreground">{s.pack}</span>}
                          <Badge variant="secondary" className="text-[9px]">{s.source}</Badge>
                        </div>
                      </td>
                      <td className="table-td text-right money">{s.qty}</td>
                      <td className="table-td text-right money font-black">{inr(s.spend)}</td>
                      <td className="table-td text-right money">{inr(s.avgUnit)}</td>
                      <td className="table-td text-right"><PriceChange value={s.priceChangePct} /></td>
                      <td className="table-td"><Spark values={months.map(m => s.monthly[m]?.spend || 0)} /></td>
                      <td className="table-td whitespace-nowrap text-xs text-muted-foreground">{s.lastDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Product detail */}
      <Dialog open={!!selected} onOpenChange={o => { if (!o) setSelected(null); }} className="max-w-2xl">
        {selected && (
          <>
            <DialogHeader>
              <DialogTitle>{selected.name}</DialogTitle>
              <DialogDescription>
                {selected.pack && `${selected.pack} · `}{selected.source} · {selected.orders} purchase{selected.orders === 1 ? '' : 's'}
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                ['Spend', inr(selected.spend)],
                ['Quantity', String(selected.qty)],
                ['Avg unit price', inr(selected.avgUnit)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-muted/60 border border-border/50 p-3 text-center">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">{k}</p>
                  <p className="money text-sm font-black mt-0.5">{v}</p>
                </div>
              ))}
            </div>

            <p className="text-xs font-bold text-foreground mb-1">Unit price per purchase</p>
            {selected.purchases.length < 2 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">Needs at least two purchases to show a price trend.</p>
            ) : (
              <div style={{ height: 180 }} role="img" aria-label="Unit price over time">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={selected.purchases.map(p => ({ label: p.date.slice(5), unit: p.unit }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
                    <YAxis width={44} domain={['auto', 'auto']} tickLine={false} axisLine={false} tickFormatter={inrCompact} tick={axisTick} />
                    <Tooltip content={<Tip fmt={inr} />} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '3 3' }} />
                    <Line type="stepAfter" dataKey="unit" stroke="var(--series-2)" strokeWidth={2} dot={{ r: 3.5, fill: 'var(--series-2)', stroke: 'hsl(var(--card))', strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            <p className="text-xs font-bold text-foreground mt-4 mb-1">Monthly quantity</p>
            <div style={{ height: 150 }} role="img" aria-label="Monthly quantity">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={months.map(m => ({ label: monthLabel(m), qty: selected.monthly[m]?.qty || 0 }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
                  <YAxis width={32} allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
                  <Tooltip content={<Tip fmt={(n: number) => `${n} units`} />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
                  <Bar dataKey="qty" fill="var(--series-7)" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 max-h-40 overflow-y-auto rounded-xl border border-border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-card"><tr className="text-left border-b border-border"><th className="table-th">Date</th><th className="table-th text-right">Qty</th><th className="table-th text-right">Paid</th><th className="table-th text-right">Unit</th></tr></thead>
                <tbody>
                  {[...selected.purchases].reverse().map(p => (
                    <tr key={p.date} className="table-row"><td className="table-td">{p.date}</td><td className="table-td text-right money">{p.qty}</td><td className="table-td text-right money">{inr(p.paid)}</td><td className="table-td text-right money">{inr(p.unit)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
