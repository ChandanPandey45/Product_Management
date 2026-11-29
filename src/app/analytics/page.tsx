'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, Minus } from 'lucide-react';
import { useKhata } from '@/context/KhataContext';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchJsonWithRetry } from '@/lib/fetchWithRetry';
import { Select } from '@/components/ui/select';
import { inr, inrCompact, monthLabel } from '@/components/charts/chart-utils';
import { blinkitConsumption, lastMonths, pctChange, type BlinkitOrderLike } from '@/lib/consumption';
import { parsePlacedDate } from '@/lib/dates';
import { isFunFriday } from '@/lib/funfriday/planner';

const MONTH_COUNT = 6;
const MON: Record<string, string> = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };

// Fruit dates arrive as "20-Nov-2026" (local) or "2026-11-20" (database).
function fruitMonth(date: string): string {
  const iso = date.match(/^(\d{4})-(\d{2})-\d{2}/);
  if (iso) return `${iso[1]}-${iso[2]}`;
  const dmy = date.match(/^(\d{1,2})[-\s/]([A-Za-z]{3})[a-z]*[-\s/](\d{4})/);
  if (dmy && MON[dmy[2].toLowerCase()]) return `${dmy[3]}-${MON[dmy[2].toLowerCase()]}`;
  return '';
}

interface FruitLogLike {
  date: string;
  items: { name: string; qty: number; unit: string; total?: number; rate?: number }[];
}

// ── Change badge: arrow + sign + colour (never colour alone). For spend/consumption, up = worse. ──
function Change({ value, invert = false }: { value: number | null; invert?: boolean }) {
  if (value === null) return <span className="text-xs font-semibold text-muted-foreground">new</span>;
  const flat = Math.abs(value) < 0.5;
  const up = value > 0;
  const bad = invert ? !up : up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone = flat ? 'text-muted-foreground' : bad ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400';
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-extrabold ${tone}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {flat ? 'flat' : `${up ? '+' : ''}${value.toFixed(0)}%`}
    </span>
  );
}

function Kpi({ label, value, change, sub }: { label: string; value: string; change: number | null; sub: string }) {
  return (
    <Card className="p-5 border-border space-y-1.5">
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="money text-2xl font-black text-foreground">{value}</p>
      <div className="flex items-center gap-2">
        <Change value={change} />
        <span className="text-[11px] text-muted-foreground font-medium">{sub}</span>
      </div>
    </Card>
  );
}

function Tip({ active, payload, label, fmt }: any) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s: number, p: any) => s + (Number(p.value) || 0), 0);
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-xl text-xs space-y-1 min-w-[140px]">
      <p className="font-bold text-muted-foreground">{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-foreground font-semibold">
            <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.stroke }} />
            {p.name}
          </span>
          <span className="money text-foreground">{fmt(Number(p.value))}</span>
        </div>
      ))}
      {payload.length > 1 && (
        <div className="flex items-center justify-between gap-4 border-t border-border pt-1">
          <span className="font-bold text-foreground">Total</span>
          <span className="money text-foreground">{fmt(total)}</span>
        </div>
      )}
    </div>
  );
}

const axisTick = { fill: 'var(--chart-axis)', fontSize: 11 };

export default function AnalyticsPage() {
  const { transactions, isLoading } = useKhata();
  const [orders, setOrders] = useState<BlinkitOrderLike[]>([]);
  const [fruitLogs, setFruitLogs] = useState<FruitLogLike[]>([]);
  const [ready, setReady] = useState(false);
  const [item, setItem] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    (async () => {
      try {
        const d = await fetchJsonWithRetry('/api/blinkit/sync', { signal });
        if (Array.isArray(d.orders)) setOrders(d.orders);
      } catch { /* offline: charts fall back to ledger data */ }
      try {
        const local = localStorage.getItem('tranzita_fruit_logs_v5');
        let logs: FruitLogLike[] = local ? JSON.parse(local) : [];
        if (!logs.length) {
          const d = await fetchJsonWithRetry('/api/fruits', { signal });
          if (Array.isArray(d.data)) logs = d.data;
        }
        setFruitLogs(logs);
      } catch { /* ignore */ }
      if (!signal.aborted) setReady(true);
    })();
    return () => controller.abort();
  }, []);

  const months = useMemo(() => lastMonths(MONTH_COUNT), []);
  const curr = months[months.length - 1];
  const prev = months[months.length - 2];

  // ── COST: monthly spend by source ──
  const cost = useMemo(() => {
    const rows = months.map(m => ({ key: m, label: monthLabel(m), Blinkit: 0, Amazon: 0, Gyan: 0, Fruits: 0, FunFriday: 0, Other: 0, orders: 0 }));
    const byKey = new Map(rows.map(r => [r.key, r]));
    transactions.forEach(t => {
      if (t.type !== 'EXPENSE') return;
      const r = byKey.get((t.date || '').slice(0, 7));
      if (!r) return;
      const text = `${t.title} ${t.vendorName}`.toLowerCase();
      if (isFunFriday(t)) r.FunFriday += t.amount;
      else if (text.includes('blinkit')) { r.Blinkit += t.amount; r.orders += 1; }
      else if (text.includes('amazon')) r.Amazon += t.amount;
      else if (text.includes('gyan fresh')) r.Gyan += t.amount;
      else if (text.includes('fruit')) r.Fruits += t.amount;
      else r.Other += t.amount;
    });
    return rows.map(r => ({ ...r, total: r.Blinkit + r.Amazon + r.Gyan + r.Fruits + r.FunFriday + r.Other, aov: r.orders ? r.Blinkit / r.orders : 0 }));
  }, [transactions, months]);

  // ── CONSUMPTION: Blinkit packs per month per item ──
  const lines = useMemo(() => blinkitConsumption(orders), [orders]);
  const itemTotals = useMemo(() => {
    const m = new Map<string, { qty: number; byMonth: Record<string, number>; pack: string }>();
    lines.forEach(l => {
      const key = l.pack ? `${l.name} · ${l.pack}` : l.name;
      const e = m.get(key) || { qty: 0, byMonth: {}, pack: l.pack };
      e.qty += l.qty;
      e.byMonth[l.month] = (e.byMonth[l.month] || 0) + l.qty;
      m.set(key, e);
    });
    return [...m.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.qty - a.qty);
  }, [lines]);

  useEffect(() => {
    if (!item && itemTotals.length) setItem(itemTotals[0].name);
  }, [itemTotals, item]);

  const totalPacksByMonth = useMemo(
    () => months.map(m => ({ key: m, label: monthLabel(m), packs: lines.filter(l => l.month === m).reduce((s, l) => s + l.qty, 0) })),
    [lines, months]
  );

  const itemSeries = useMemo(() => {
    const it = itemTotals.find(i => i.name === item);
    return months.map(m => ({ key: m, label: monthLabel(m), qty: it?.byMonth[m] || 0 }));
  }, [itemTotals, item, months]);

  const movers = useMemo(
    () =>
      itemTotals
        .map(i => {
          const c = i.byMonth[curr] || 0;
          const p = i.byMonth[prev] || 0;
          return { name: i.name, pack: i.pack, curr: c, prev: p, delta: c - p, pct: pctChange(c, p) };
        })
        .filter(i => i.curr || i.prev)
        .sort((a, b) => b.delta - a.delta)
        .slice(0, 8),
    [itemTotals, curr, prev]
  );

  // ── Fruit consumption: kg per month ──
  const fruit = useMemo(() => {
    const rows = months.map(m => ({ key: m, label: monthLabel(m), qty: 0, cost: 0 }));
    const byKey = new Map(rows.map(r => [r.key, r]));
    fruitLogs.forEach(log => {
      const r = byKey.get(fruitMonth(log.date || ''));
      if (!r) return;
      log.items?.forEach(i => {
        r.qty += Number(i.qty) || 0;
        r.cost += Number(i.total ?? (Number(i.qty) || 0) * (Number(i.rate) || 0)) || 0;
      });
    });
    return rows;
  }, [fruitLogs, months]);

  const cCur = cost[cost.length - 1];
  const cPrev = cost[cost.length - 2];
  const pCur = totalPacksByMonth[totalPacksByMonth.length - 1].packs;
  const pPrev = totalPacksByMonth[totalPacksByMonth.length - 2].packs;
  const loading = isLoading || !ready;
  const hasCost = cost.some(c => c.total > 0);

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Insights</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Cost &amp; Consumption Insights</h1>
            <p className="section-sub mt-1">
              How spending and usage changed over the last {MONTH_COUNT} months. Red ▲ means an increase (more cost or more consumption).
            </p>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {loading ? (
            [0, 1, 2, 3].map(i => <Skeleton key={i} className="h-[112px]" />)
          ) : (
            <>
              <Kpi label={`Spend · ${monthLabel(curr)}`} value={inr(cCur.total)} change={pctChange(cCur.total, cPrev.total)} sub={`vs ${monthLabel(prev)} (${inr(cPrev.total)})`} />
              <Kpi label="Avg Blinkit order" value={inr(cCur.aov)} change={pctChange(cCur.aov, cPrev.aov)} sub={`vs ${inr(cPrev.aov)} last month`} />
              <Kpi label="Blinkit packs ordered" value={String(pCur)} change={pctChange(pCur, pPrev)} sub={`vs ${pPrev} last month`} />
              <Kpi
                label="Fruit bought (kg)"
                value={fruit[fruit.length - 1].qty.toFixed(1)}
                change={pctChange(fruit[fruit.length - 1].qty, fruit[fruit.length - 2].qty)}
                sub={`vs ${fruit[fruit.length - 2].qty.toFixed(1)} last month`}
              />
            </>
          )}
        </div>

        {/* COST */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6 space-y-4 border-border lg:col-span-2">
            <div>
              <h2 className="section-title">Monthly cost by source</h2>
              <p className="section-sub mt-0.5">Stacked: Blinkit, Amazon, Gyan Fresh, fruits, Fun Friday and everything else</p>
            </div>
            {loading ? <Skeleton className="h-[280px]" /> : !hasCost ? (
              <p className="py-20 text-center text-xs text-muted-foreground">No expenses recorded in this period.</p>
            ) : (
              <div style={{ height: 280 }} role="img" aria-label="Monthly cost by source, stacked">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cost} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
                    <YAxis width={52} tickLine={false} axisLine={false} tickFormatter={inrCompact} tick={axisTick} />
                    <Tooltip content={<Tip fmt={inr} />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
                    <Legend iconType="square" wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Blinkit" stackId="c" fill="var(--series-1)" stroke="hsl(var(--card))" strokeWidth={2} />
                    <Bar dataKey="Amazon" stackId="c" fill="var(--series-7)" stroke="hsl(var(--card))" strokeWidth={2} />
                    <Bar dataKey="Gyan" name="Gyan Fresh" stackId="c" fill="var(--series-5)" stroke="hsl(var(--card))" strokeWidth={2} />
                    <Bar dataKey="Fruits" stackId="c" fill="var(--series-3)" stroke="hsl(var(--card))" strokeWidth={2} />
                    <Bar dataKey="FunFriday" name="Fun Friday" stackId="c" fill="var(--series-8)" stroke="hsl(var(--card))" strokeWidth={2} />
                    <Bar dataKey="Other" stackId="c" fill="var(--series-2)" stroke="hsl(var(--card))" strokeWidth={2} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4 border-border">
            <div>
              <h2 className="section-title">Average order value</h2>
              <p className="section-sub mt-0.5">Blinkit spend per order, per month</p>
            </div>
            {loading ? <Skeleton className="h-[280px]" /> : (
              <div style={{ height: 280 }} role="img" aria-label="Average Blinkit order value per month">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={cost} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
                    <YAxis width={48} tickLine={false} axisLine={false} tickFormatter={inrCompact} tick={axisTick} />
                    <Tooltip content={<Tip fmt={inr} />} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '3 3' }} />
                    <Line type="monotone" dataKey="aov" name="Avg order" stroke="var(--series-2)" strokeWidth={2} dot={{ r: 4, fill: 'var(--series-2)', stroke: 'hsl(var(--card))', strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        {/* CONSUMPTION */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6 space-y-4 border-border lg:col-span-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="section-title">Item consumption</h2>
                <p className="section-sub mt-0.5">Packs ordered per month from Blinkit</p>
              </div>
              {itemTotals.length > 0 && (
                <Select
                  ariaLabel="Item"
                  value={item}
                  onValueChange={setItem}
                  className="w-full sm:w-72"
                  options={itemTotals.slice(0, 25).map(i => ({ value: i.name, label: `${i.name} (${i.qty})` }))}
                />
              )}
            </div>
            {loading ? <Skeleton className="h-[260px]" /> : itemTotals.length === 0 ? (
              <p className="py-20 text-center text-xs text-muted-foreground">
                No item data yet. Run a Blinkit sync to load order items.
              </p>
            ) : (
              <div style={{ height: 260 }} role="img" aria-label={`Monthly packs of ${item}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={itemSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="itemFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--series-7)" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="var(--series-7)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
                    <YAxis width={36} allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} />
                    <Tooltip content={<Tip fmt={(n: number) => `${n} packs`} />} cursor={{ stroke: 'var(--chart-axis)', strokeDasharray: '3 3' }} />
                    <Area type="monotone" dataKey="qty" name={item} stroke="var(--series-7)" strokeWidth={2} fill="url(#itemFill)" dot={{ r: 4, fill: 'var(--series-7)', stroke: 'hsl(var(--card))', strokeWidth: 2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="p-6 space-y-4 border-border">
            <div>
              <h2 className="section-title">Fruit consumption</h2>
              <p className="section-sub mt-0.5">Quantity bought per month (kg / units)</p>
            </div>
            {loading ? <Skeleton className="h-[260px]" /> : !fruit.some(f => f.qty > 0) ? (
              <p className="py-20 text-center text-xs text-muted-foreground">No fruit purchases logged in this period.</p>
            ) : (
              <div style={{ height: 260 }} role="img" aria-label="Fruit quantity bought per month">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fruit} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} />
                    <YAxis width={36} tickLine={false} axisLine={false} tick={axisTick} />
                    <Tooltip content={<Tip fmt={(n: number) => n.toFixed(1)} />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
                    <Bar dataKey="qty" name="Quantity" fill="var(--series-3)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
        </div>

        {/* MOVERS */}
        <Card className="p-6 space-y-4 border-border">
          <div>
            <h2 className="section-title">Biggest changes in consumption</h2>
            <p className="section-sub mt-0.5">
              {monthLabel(curr)} vs {monthLabel(prev)}, packs ordered. Sorted by largest increase.
            </p>
          </div>
          {loading ? <Skeleton className="h-40" /> : movers.length === 0 ? (
            <p className="py-10 text-center text-xs text-muted-foreground">No orders in the last two months.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="table-th">Item</th>
                    <th className="table-th text-right">{monthLabel(prev)}</th>
                    <th className="table-th text-right">{monthLabel(curr)}</th>
                    <th className="table-th text-right">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {movers.map(m => (
                    <tr key={m.name} className="table-row">
                      <td className="table-td font-semibold">
                        {m.name}
                      </td>
                      <td className="table-td text-right money">{m.prev}</td>
                      <td className="table-td text-right money">{m.curr}</td>
                      <td className="table-td text-right"><Change value={m.pct} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
