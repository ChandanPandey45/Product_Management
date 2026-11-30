'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Zap, ShoppingBag, Download, Search, Package, Clock, ShieldCheck,
  CheckCircle2, ArrowLeft, RefreshCw, FileText, ChevronDown, ChevronUp, Sparkles, Filter,
  PieChart, BarChart3, TrendingUp, Milk, Info, Puzzle
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { fetchJsonWithRetry } from '@/lib/fetchWithRetry';
import { Select } from '@/components/ui/select';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { inr, inrCompact } from '@/components/charts/chart-utils';
import { DailySpendChart } from '@/components/charts/DailySpendChart';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProductThumb } from '@/components/blinkit/ProductThumb';
import { exportBlinkitOrdersExcel } from '@/lib/excelExport';
import { tryParsePlacedDate } from '@/lib/dates';

export interface SyncedOrder {
  orderId: string;
  cartId: string;
  blinkitOrder: string;
  placed: string;
  payment: string;
  mrp: number;
  discount: number;
  itemTotal: number;
  billTotal: number;
  items: string;
  url: string;
}

export interface ParsedItem {
  name: string;
  qty?: string;
}

function isMetadataStr(str: string): boolean {
  if (!str) return true;
  const s = str.trim();
  if (s.length === 0) return true;
  if (/^(Order id|ORD\d+|Cart ID|Payment|Paid|Deliver to|Order placed|FREE|\+₹|-₹|Surge charge|Handling charge|Small cart fee|Refund details|Tranzita|Levana|Cyber Heights|Vibhuti|Gomti|Lucknow|10th Floor|1014|bill details|mrp|product discount|item total|delivery charges|bill total|order details)$/i.test(s)) return true;
  if (/^Paid\s+(via|Online|Card|UPI|Cash|Blinkit)/i.test(s)) return true;
  if (/^[+-]?₹\d+/i.test(s)) return true;
  if (/^placed\s+/i.test(s)) return true;
  return false;
}

function isQtyPart(str: string): boolean {
  const s = str.trim();
  if (/^(?:\d+\s*(?:kg|g|l|ml|ltr|pack|pkt|units?|doz|pcs)?\s*)?x\s*\d+$/i.test(s)) return true;
  if (/^\d+\s*(?:kg|g|l|ml|ltr|pack|pkt|units?|doz|pcs)\s*x\s*\d+$/i.test(s)) return true;
  return false;
}

function parseItemsFromSummary(itemsStr: string): ParsedItem[] {
  if (!itemsStr) return [{ name: 'Blinkit Office Pantry Supplies' }];

  const rawParts = itemsStr
    .split('|')
    .map(i => i.trim())
    .filter(i => !isMetadataStr(i));

  if (rawParts.length === 0) return [{ name: 'Blinkit Office Pantry Supplies' }];

  const result: ParsedItem[] = [];

  for (const part of rawParts) {
    if (isQtyPart(part) && result.length > 0) {
      result[result.length - 1].qty = part;
    } else {
      const qtyMatch = part.match(/^(\d+\s*(?:x|kg|g|l|ml|pack|pkt|units?|doz)?)\s+(.+)/i);
      if (qtyMatch) {
        result.push({ qty: qtyMatch[1].trim(), name: qtyMatch[2].trim() });
      } else {
        result.push({ name: part });
      }
    }
  }

  return result;
}

function estimateOrderMilkCost(order: SyncedOrder): number {
  const itemsText = order.items || '';
  let milkAmount = 0;

  // 1 Ltr Taaza (~₹59)
  const m1 = itemsText.match(/(?:Amul Taaza Toned|Amul Taaza Toned Fresh)\s+Milk\s*\|\s*1\s*ltr\s*x\s*(\d+)/i);
  if (m1) milkAmount += parseInt(m1[1], 10) * 59;

  // 500 ml Taaza (~₹30)
  const m2 = itemsText.match(/(?:Amul Taaza Toned|Amul Taaza Toned Fresh)\s+Milk\s*\|\s*500\s*ml\s*x\s*(\d+)/i);
  if (m2) milkAmount += parseInt(m2[1], 10) * 30;

  // 450 ml Moti (~₹33)
  const m3 = itemsText.match(/Amul Moti Toned Milk[^\|]*\|\s*450\s*ml\s*x\s*(\d+)/i);
  if (m3) milkAmount += parseInt(m3[1], 10) * 33;

  // Single items without explicit x QTY
  if (!m1 && /Amul Taaza Toned Milk\s*\|\s*1\s*ltr\b/i.test(itemsText)) milkAmount += 59;
  if (!m2 && /Amul Taaza Toned Milk\s*\|\s*500\s*ml\b/i.test(itemsText)) milkAmount += 30;

  const totalBill = order.billTotal || order.itemTotal || order.mrp || 0;
  return Math.min(milkAmount, totalBill);
}

function formatOriginalDate(placedStr: string): string {
  const iso = tryParsePlacedDate(placedStr);
  if (!iso) return placedStr || 'N/A';
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getOrderMonthKey(placedStr: string): string {
  const iso = tryParsePlacedDate(placedStr);
  if (!iso) return 'Unknown';
  const [year, month] = iso.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

const fmt2 = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;

function MonthTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-xl text-xs space-y-0.5">
      <p className="font-bold text-foreground">{label}</p>
      <p className="text-muted-foreground font-medium">{row.count} {row.count === 1 ? 'order' : 'orders'}</p>
      <p className="money text-foreground">Without milk: {inr(row.nonMilk)}</p>
      <p className="money text-foreground">Milk: {inr(row.milk)}</p>
      <p className="money text-sm text-foreground font-bold">Total: {inr(row.total)}</p>
    </div>
  );
}

function ItemTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-xl text-xs space-y-0.5">
      <p className="font-bold text-foreground max-w-[220px]">{r.fullName}</p>
      <p className="text-muted-foreground font-medium">Ordered in {r.occurrences} {r.occurrences === 1 ? 'order' : 'orders'}</p>
    </div>
  );
}

function MonthlySpendChart({ data, height = 280 }: { data: { monthKey: string; count: number; total: number; milk: number; nonMilk: number }[]; height?: number }) {
  if (data.length === 0 || !data.some(d => d.total > 0)) {
    return <div className="flex items-center justify-center text-xs text-muted-foreground font-medium" style={{ height }}>No spend recorded yet.</div>;
  }
  return (
    <div style={{ height }} role="img" aria-label="Monthly Blinkit spend split into milk and other items">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="monthKey" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
          <YAxis width={52} tickLine={false} axisLine={false} tickFormatter={inrCompact} tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
          <Tooltip content={<MonthTooltip />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
          <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'var(--chart-axis)' }} />
          <Bar dataKey="nonMilk" name="Without milk" stackId="a" fill="var(--series-3)" maxBarSize={44} />
          <Bar dataKey="milk" name="Milk" stackId="a" fill="var(--series-1)" radius={[4, 4, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function TopItemsChart({ items, height = 320 }: { items: { name: string; occurrences: number }[]; height?: number }) {
  const rows = items.slice(0, 8).map(i => ({
    fullName: i.name,
    name: i.name.length > 22 ? `${i.name.slice(0, 21)}…` : i.name,
    occurrences: i.occurrences,
  }));
  if (rows.length === 0) {
    return <div className="flex items-center justify-center text-xs text-muted-foreground font-medium" style={{ height }}>No items yet.</div>;
  }
  return (
    <div style={{ height }} role="img" aria-label="Most frequently ordered Blinkit items">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 36, left: 0, bottom: 0 }} barCategoryGap={10}>
          <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" width={140} tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
          <Tooltip content={<ItemTooltip />} cursor={{ fill: 'hsl(var(--muted) / 0.6)' }} />
          <Bar dataKey="occurrences" radius={[0, 4, 4, 0]} maxBarSize={18}>
            {rows.map(r => <Cell key={r.fullName} fill="var(--series-4)" />)}
            <LabelList dataKey="occurrences" position="right" style={{ fill: 'hsl(var(--foreground))', fontSize: 11, fontWeight: 700 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Kpi({ label, value, sub, tone = 'default', icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: 'default' | 'brand' | 'good' | 'milk'; icon?: React.ReactNode }) {
  const toneCls = {
    default: 'text-foreground',
    brand: 'text-amber-600 dark:text-yellow-400',
    good: 'text-emerald-600 dark:text-emerald-400',
    milk: 'text-sky-600 dark:text-sky-400',
  }[tone];
  return (
    <Card className="p-5 space-y-1.5">
      <div className="flex items-center justify-between text-muted-foreground">
        <p className="text-[11px] font-bold uppercase tracking-wider">{label}</p>
        {icon}
      </div>
      <p className={`money font-black text-2xl ${toneCls}`}>{value}</p>
      {sub && <p className="text-xs text-muted-foreground font-medium">{sub}</p>}
    </Card>
  );
}

function EmptyState({ icon, title, hint }: { icon: React.ReactNode; title: string; hint: string }) {
  return (
    <Card className="p-12 text-center space-y-3 border-dashed">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-400/15 text-amber-500 flex items-center justify-center">{icon}</div>
      <p className="font-bold text-foreground text-base">{title}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Card>
  );
}

export default function BlinkitPage() {
  const [orders, setOrders] = useState<SyncedOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'CATALOG' | 'ORDERS' | 'ANALYTICS'>('CATALOG');
  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('CURRENT');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [showAnalysisModal, setShowAnalysisModal] = useState<boolean>(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchBlinkitData(controller.signal);
    return () => controller.abort();
  }, []);

  const fetchBlinkitData = async (signal?: AbortSignal) => {
    setIsLoading(true);
    try {
      const data = await fetchJsonWithRetry('/api/blinkit/sync', { signal });
      if (data.success && data.orders) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error('Failed to load Blinkit page data:', err);
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  };

  // Dynamically compute month options & detect latest month from live order sheet dataset
  const availableMonths = useMemo(() => {
    const monthCounts = new Map<string, { key: string; label: string; year: number; monthIdx: number; count: number }>();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    orders.forEach(o => {
      const mk = getOrderMonthKey(o.placed);
      const parts = mk.split(' ');
      const mStr = parts[0] || 'Sep';
      const yNum = parseInt(parts[1] || '2026', 10);
      const mIdx = monthNames.findIndex(m => m.toLowerCase() === mStr.toLowerCase());

      if (!monthCounts.has(mk)) {
        monthCounts.set(mk, {
          key: mk,
          label: mk,
          year: yNum,
          monthIdx: mIdx >= 0 ? mIdx : 0,
          count: 1,
        });
      } else {
        monthCounts.get(mk)!.count += 1;
      }
    });

    const sorted = Array.from(monthCounts.values()).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.monthIdx - a.monthIdx;
    });

    const latestMonthKey = sorted.length > 0 ? sorted[0].key : 'Sep 2026';
    const latestMonthObj = sorted.length > 0 ? sorted[0] : { key: 'Sep 2026', label: 'Sep 2026', count: 0 };
    const pastMonths = sorted.slice(1);

    return {
      latestKey: latestMonthKey,
      latestObj: latestMonthObj,
      pastMonths,
      totalCount: orders.length
    };
  }, [orders]);

  // Orders filtered by selected Month/Date filter
  const timeFilteredOrders = useMemo(() => {
    if (monthFilter === 'ALL') return orders;
    if (monthFilter === 'CURRENT' || !monthFilter) {
      return orders.filter(o => getOrderMonthKey(o.placed) === availableMonths.latestKey);
    }
    return orders.filter(o => getOrderMonthKey(o.placed) === monthFilter);
  }, [orders, monthFilter, availableMonths]);

  // Aggregated Item Catalog for selected month/timeframe
  const aggregatedItemsCatalog = useMemo(() => {
    const itemMap = new Map<string, { name: string; occurrences: number; sampleQty?: string; lastOrdered?: string }>();

    timeFilteredOrders.forEach(order => {
      const parsedList = parseItemsFromSummary(order.items);
      parsedList.forEach(item => {
        const key = item.name.toLowerCase().trim();
        if (!key) return;

        if (!itemMap.has(key)) {
          itemMap.set(key, {
            name: item.name,
            occurrences: 1,
            sampleQty: item.qty || '1',
            lastOrdered: order.placed || 'Recent',
          });
        } else {
          const existing = itemMap.get(key)!;
          existing.occurrences += 1;
          if (item.qty) existing.sampleQty = item.qty;
          if (order.placed) existing.lastOrdered = order.placed;
        }
      });
    });

    return Array.from(itemMap.values()).sort((a, b) => b.occurrences - a.occurrences);
  }, [timeFilteredOrders]);

  // Filtered Catalog by search query
  const filteredCatalogItems = useMemo(() => {
    if (!searchQuery.trim()) return aggregatedItemsCatalog;
    const q = searchQuery.toLowerCase();
    return aggregatedItemsCatalog.filter(i => i.name.toLowerCase().includes(q));
  }, [aggregatedItemsCatalog, searchQuery]);

  // Filtered Orders by search query
  const filteredOrders = useMemo(() => {
    if (!searchQuery.trim()) return timeFilteredOrders;
    const q = searchQuery.toLowerCase();
    return timeFilteredOrders.filter(o => o.blinkitOrder.toLowerCase().includes(q) || o.items.toLowerCase().includes(q));
  }, [timeFilteredOrders, searchQuery]);

  // Financial Stats for selected timeframe
  const totalBlinkitSpend = useMemo(() => {
    return timeFilteredOrders.reduce((sum, o) => sum + (o.billTotal || o.itemTotal || o.mrp || 0), 0);
  }, [timeFilteredOrders]);

  const dailyEntries = useMemo(
    () => timeFilteredOrders.map(o => ({ date: tryParsePlacedDate(o.placed) || '', amount: o.billTotal || o.itemTotal || o.mrp || 0 })),
    [timeFilteredOrders]
  );

  const totalBlinkitSavings = useMemo(() => {
    return timeFilteredOrders.reduce((sum, o) => sum + (o.discount || (o.mrp > o.billTotal ? o.mrp - o.billTotal : 0)), 0);
  }, [timeFilteredOrders]);

  // Monthly Analytics Breakdown (With vs Without Milk)
  const monthlyAnalytics = useMemo(() => {
    const map = new Map<string, { monthKey: string; count: number; total: number; milk: number; nonMilk: number }>();

    orders.forEach(order => {
      const mk = getOrderMonthKey(order.placed);
      const bill = order.billTotal || order.itemTotal || order.mrp || 0;
      const milk = estimateOrderMilkCost(order);
      const nonMilk = Math.max(0, bill - milk);

      if (!map.has(mk)) {
        map.set(mk, { monthKey: mk, count: 1, total: bill, milk, nonMilk });
      } else {
        const current = map.get(mk)!;
        current.count += 1;
        current.total += bill;
        current.milk += milk;
        current.nonMilk += nonMilk;
      }
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return Array.from(map.values()).sort((a, b) => {
      const [mStrA, yStrA] = a.monthKey.split(' ');
      const [mStrB, yStrB] = b.monthKey.split(' ');
      const yA = parseInt(yStrA || '2026', 10);
      const yB = parseInt(yStrB || '2026', 10);
      if (yA !== yB) return yB - yA;
      const mA = monthNames.findIndex(m => m.toLowerCase() === (mStrA || '').toLowerCase());
      const mB = monthNames.findIndex(m => m.toLowerCase() === (mStrB || '').toLowerCase());
      return mB - mA;
    });
  }, [orders]);

  const overallAnalyticsTotals = useMemo(() => {
    return monthlyAnalytics.reduce((acc, curr) => ({
      orders: acc.orders + curr.count,
      total: acc.total + curr.total,
      milk: acc.milk + curr.milk,
      nonMilk: acc.nonMilk + curr.nonMilk,
    }), { orders: 0, total: 0, milk: 0, nonMilk: 0 });
  }, [monthlyAnalytics]);

  // Top items across all orders (analytics)
  const allTopItems = useMemo(() => {
    const m = new Map<string, { name: string; occurrences: number }>();
    orders.forEach(o => {
      parseItemsFromSummary(o.items).forEach(it => {
        const key = it.name.toLowerCase().trim();
        if (!key) return;
        const e = m.get(key);
        if (e) e.occurrences += 1;
        else m.set(key, { name: it.name, occurrences: 1 });
      });
    });
    return Array.from(m.values()).sort((a, b) => b.occurrences - a.occurrences);
  }, [orders]);

  const chronologicalMonths = useMemo(() => [...monthlyAnalytics].reverse(), [monthlyAnalytics]);
  const milkShare = ((overallAnalyticsTotals.milk / (overallAnalyticsTotals.total || 1)) * 100).toFixed(1);
  const nonMilkShare = ((overallAnalyticsTotals.nonMilk / (overallAnalyticsTotals.total || 1)) * 100).toFixed(1);

  const monthOptions = [
    { value: 'CURRENT', label: `Latest month (${availableMonths.latestKey}) · ${availableMonths.latestObj.count} orders` },
    { value: 'ALL', label: `All time · ${availableMonths.totalCount} orders` },
    ...availableMonths.pastMonths.map(m => ({
      value: m.key,
      label: `${m.label} · ${m.count} ${m.count === 1 ? 'order' : 'orders'}`,
    })),
  ];

  const tabs = [
    { id: 'CATALOG' as const, label: `Products (${aggregatedItemsCatalog.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'ORDERS' as const, label: `Orders (${timeFilteredOrders.length})`, icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'ANALYTICS' as const, label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const periodLabel = monthFilter === 'CURRENT' ? 'Current month' : monthFilter === 'ALL' ? 'All time' : monthFilter;

  return (
    <div className="bg-background min-h-screen pb-16">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8 space-y-6">

        {/* Header */}
        <header className="relative overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-yellow-400/20 via-card to-card p-6 md:p-8">
          <div className="absolute -top-24 -right-16 w-72 h-72 bg-yellow-400/20 rounded-full blur-3xl pointer-events-none" aria-hidden />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Link href="/" className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
                  <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
                </Link>
                <Badge variant="outline" className="gap-1.5 bg-yellow-400/15 text-amber-700 dark:text-yellow-300 border-yellow-400/40">
                  <Zap className="w-3 h-3 fill-current" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">10 minute express pantry</span>
                </Badge>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-foreground tracking-tight flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-yellow-400 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg shrink-0" aria-hidden>b</span>
                Blinkit Hub
              </h1>
              <p className="text-sm text-muted-foreground max-w-xl font-medium">
                Workplace pantry purchases, product catalog and synced order history in one place.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                onClick={() => { setActiveTab('ANALYTICS'); setShowAnalysisModal(true); }}
                className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs gap-2 shadow-md shadow-yellow-500/20"
              >
                <PieChart className="w-4 h-4" /> Analyze expenses
              </Button>
              <Button
                variant="outline"
                onClick={() => exportBlinkitOrdersExcel(timeFilteredOrders)}
                disabled={timeFilteredOrders.length === 0}
                className="text-xs gap-2"
              >
                <Download className="w-4 h-4" /> Export Excel
              </Button>
              <Button asChild variant="outline" className="text-xs gap-2">
                <Link href="/extension"><Puzzle className="w-4 h-4" /> Sync extension</Link>
              </Button>
              <Button variant="outline" onClick={() => fetchBlinkitData()} disabled={isLoading} className="text-xs gap-2" aria-label="Refresh data">
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
              </Button>
            </div>
          </div>
        </header>

        {/* KPIs */}
        <section aria-label="Summary" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[116px] rounded-2xl" />)
          ) : (
            <>
              <Kpi
                label="Total spend" tone="brand"
                value={`₹${totalBlinkitSpend.toLocaleString('en-IN')}`}
                sub={`${timeFilteredOrders.length} orders · ${periodLabel}`}
                icon={<ShoppingBag className="w-4 h-4" />}
              />
              <Kpi
                label="Instant savings" tone="good"
                value={`₹${totalBlinkitSavings.toLocaleString('en-IN')}`}
                sub="Product discounts applied"
                icon={<Sparkles className="w-4 h-4" />}
              />
              <Kpi
                label="Unique products"
                value={aggregatedItemsCatalog.length}
                sub="Distinct items ordered"
                icon={<Package className="w-4 h-4" />}
              />
              <Kpi
                label="Delivery speed"
                value={<span className="flex items-center gap-1.5 text-xl"><Clock className="w-5 h-5 text-amber-500" /> ~10 mins</span>}
                sub="Instant office delivery"
                icon={<ShieldCheck className="w-4 h-4" />}
              />
            </>
          )}
        </section>

        {/* Controls */}
        <Card className="p-3 sm:p-4 hover:shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div role="tablist" aria-label="Blinkit sections" className="flex items-center gap-1 bg-muted p-1 rounded-xl w-full lg:w-auto overflow-x-auto">
              {tabs.map(t => (
                <button
                  key={t.id}
                  role="tab"
                  type="button"
                  aria-selected={activeTab === t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex-1 lg:flex-initial whitespace-nowrap py-2 px-3.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    activeTab === t.id
                      ? 'bg-yellow-400 text-slate-950 shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
              <div className="relative w-full sm:w-72 flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-amber-500 absolute left-3.5 z-10 pointer-events-none" aria-hidden />
                <Select
                  value={monthFilter}
                  onValueChange={setMonthFilter}
                  options={monthOptions}
                  ariaLabel="Filter by month"
                  className="pl-9"
                />
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" aria-hidden />
                <input
                  type="text"
                  aria-label={activeTab === 'CATALOG' ? 'Search catalog' : 'Search orders'}
                  placeholder={activeTab === 'CATALOG' ? 'Search catalog...' : 'Search orders...'}
                  className="input pl-9 pr-8 text-xs h-10"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-muted-foreground hover:text-foreground text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Spend by date follows the month filter, on every tab. */}
        {isLoading ? (
          <Skeleton className="h-[340px] rounded-2xl" />
        ) : (
          <Card className="p-5 sm:p-6 space-y-4 hover:shadow-sm">
            <div>
              <h2 className="section-title">Blinkit spend by date</h2>
              <p className="section-sub mt-0.5">{periodLabel}</p>
            </div>
            <DailySpendChart entries={dailyEntries} label="Blinkit spend for each date in the selected month filter" />
          </Card>
        )}

        {/* CATALOG */}
        {activeTab === 'CATALOG' && (
          <div role="tabpanel" className="space-y-4">
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1700px]:grid-cols-6 gap-4">
                {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-60 rounded-2xl" />)}
              </div>
            ) : filteredCatalogItems.length === 0 ? (
              <EmptyState
                icon={<Package className="w-7 h-7" />}
                title={searchQuery ? 'No items match your search' : 'No products yet'}
                hint={searchQuery ? 'Try clearing the search query.' : 'Run a sync from the Blinkit integration to import your orders.'}
              />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 min-[1700px]:grid-cols-6 gap-3 sm:gap-4">
                {filteredCatalogItems.map(item => (
                  <Card
                    key={item.name}
                    className="p-3 sm:p-4 hover:border-yellow-500/50 flex flex-col justify-between gap-3 group overflow-hidden"
                  >
                    <div className="space-y-3">
                      <div className="relative w-full h-28 sm:h-36 rounded-xl bg-muted overflow-hidden border border-border/80">
                        <ProductThumb name={item.name} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-md text-yellow-400 font-mono text-[10px] font-black border border-yellow-400/40">
                          {item.occurrences}x
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-foreground line-clamp-2 min-h-[2.5rem] group-hover:text-amber-500 transition-colors">
                        {item.name}
                      </h4>
                    </div>
                    <div className="pt-2 border-t border-border flex items-center justify-between gap-2 text-[11px] text-muted-foreground font-medium">
                      <span className="truncate">Pack <strong className="text-foreground">{item.sampleQty}</strong></span>
                      <span className="truncate">{formatOriginalDate(item.lastOrdered || '')}</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ORDERS */}
        {activeTab === 'ORDERS' && (
          <div role="tabpanel" className="space-y-3">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)
            ) : filteredOrders.length === 0 ? (
              <EmptyState
                icon={<ShoppingBag className="w-7 h-7" />}
                title="No orders found"
                hint={searchQuery ? 'Try clearing the search query.' : 'Sync from Blinkit to fetch your order history.'}
              />
            ) : (
              filteredOrders.map((order, idx) => {
                const isExpanded = expandedOrderId === order.orderId;
                const parsedItems = parseItemsFromSummary(order.items);
                const billAmt = order.billTotal || order.itemTotal || order.mrp || 0;
                const savings = order.discount || (order.mrp > billAmt ? order.mrp - billAmt : 0);
                const panelId = `receipt-${order.orderId || idx}`;

                return (
                  <Card
                    key={order.orderId || idx}
                    className={`overflow-hidden ${isExpanded ? 'border-yellow-500/60 shadow-lg' : 'hover:border-yellow-500/40'}`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() => setExpandedOrderId(isExpanded ? null : order.orderId)}
                      className="w-full text-left p-4 sm:p-5 flex items-center justify-between gap-3 sm:gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <div className="hidden sm:flex w-11 h-11 rounded-xl bg-yellow-400/20 text-amber-500 border border-yellow-400/30 items-center justify-center shrink-0">
                          <ShoppingBag className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-black text-amber-600 dark:text-yellow-400 text-sm">
                              {order.blinkitOrder || `BK-${order.orderId}`}
                            </span>
                            <Badge variant="outline" className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] font-bold uppercase gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Delivered
                            </Badge>
                            {savings > 0 && (
                              <Badge variant="outline" className="bg-yellow-400/20 text-amber-700 dark:text-yellow-300 border-yellow-400/30 text-[10px] font-bold">
                                Saved ₹{savings}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground font-medium truncate">
                            {parsedItems.map(i => (i.qty ? `${i.qty} ${i.name}` : i.name)).join(' • ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="money font-black text-foreground text-base sm:text-lg">₹{billAmt.toLocaleString('en-IN')}</div>
                          <span className="text-[11px] text-muted-foreground font-semibold block">{formatOriginalDate(order.placed)}</span>
                        </div>
                        <span className="p-1.5 rounded-lg bg-muted text-foreground" aria-hidden>
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div id={panelId} className="border-t border-border bg-muted/40 p-4 sm:p-5 space-y-4 animate-fade-in">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          Purchased items ({parsedItems.length})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                          {parsedItems.map((item, itemIdx) => (
                            <div key={itemIdx} className="p-2.5 rounded-xl bg-card border border-border flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <ProductThumb name={item.name} className="w-10 h-10 rounded-lg object-cover border border-border shrink-0 bg-muted" />
                                <span className="text-xs font-bold text-foreground truncate">{item.name}</span>
                              </div>
                              {item.qty && (
                                <span className="px-2 py-0.5 rounded bg-yellow-400/20 text-amber-700 dark:text-yellow-300 font-mono text-[10px] font-black shrink-0">
                                  {item.qty}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground font-medium">
                            {order.mrp > 0 && <span>MRP: <strong className="text-foreground money">₹{order.mrp}</strong></span>}
                            {order.discount > 0 && <span className="text-emerald-600 dark:text-emerald-400">Discount: <strong className="money">₹{order.discount}</strong></span>}
                            <span>Payment: <strong className="text-foreground">{order.payment || 'UPI'}</strong></span>
                          </div>
                          <span className="text-amber-600 dark:text-yellow-400 text-[11px] font-bold flex items-center gap-1">
                            <Zap className="w-3 h-3 fill-current" /> Verified 10-minute express delivery
                          </span>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        )}

        {/* ANALYTICS */}
        {activeTab === 'ANALYTICS' && (
          <div role="tabpanel" className="space-y-5 animate-fade-in">
            {isLoading ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}
                </div>
                <Skeleton className="h-80 rounded-2xl" />
              </>
            ) : orders.length === 0 ? (
              <EmptyState icon={<BarChart3 className="w-7 h-7" />} title="No analytics yet" hint="Sync your Blinkit orders to see spend trends." />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Kpi
                    label="Total spend" tone="brand"
                    value={fmt2(overallAnalyticsTotals.total)}
                    sub={`Across ${overallAnalyticsTotals.orders} orders`}
                    icon={<ShoppingBag className="w-4 h-4" />}
                  />
                  <Kpi
                    label="Milk expenses" tone="milk"
                    value={fmt2(overallAnalyticsTotals.milk)}
                    sub={`${milkShare}% of total`}
                    icon={<Milk className="w-4 h-4" />}
                  />
                  <Kpi
                    label="Net without milk" tone="good"
                    value={fmt2(overallAnalyticsTotals.nonMilk)}
                    sub={`${nonMilkShare}% of total`}
                    icon={<TrendingUp className="w-4 h-4" />}
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                  <Card className="p-5 lg:col-span-3 space-y-3 hover:shadow-sm">
                    <div>
                      <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-amber-500" /> Monthly spend
                      </h3>
                      <p className="text-xs text-muted-foreground font-medium">Milk versus everything else, per month.</p>
                    </div>
                    <MonthlySpendChart data={chronologicalMonths} />
                  </Card>
                  <Card className="p-5 lg:col-span-2 space-y-3 hover:shadow-sm">
                    <div>
                      <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                        <Package className="w-4 h-4 text-amber-500" /> Top items
                      </h3>
                      <p className="text-xs text-muted-foreground font-medium">Most frequently ordered, all time.</p>
                    </div>
                    <TopItemsChart items={allTopItems} />
                  </Card>
                </div>

                <Card className="p-4 sm:p-6 space-y-4 hover:shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
                    <div>
                      <h3 className="font-bold text-base text-foreground">Month-by-month breakdown</h3>
                      <p className="text-xs text-muted-foreground font-medium">
                        Pure milk cost versus net pantry and snack expenses.
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-yellow-500/10 text-amber-700 dark:text-yellow-400 border-yellow-500/30 text-xs font-bold w-fit">
                      {monthlyAnalytics.length} {monthlyAnalytics.length === 1 ? 'month' : 'months'} tracked
                    </Badge>
                  </div>

                  <div className="overflow-x-auto -mx-2 sm:mx-0">
                    <table className="w-full min-w-[640px] text-left text-xs border-collapse">
                      <caption className="sr-only">Monthly Blinkit expense breakdown</caption>
                      <thead>
                        <tr className="border-b border-border text-muted-foreground font-bold uppercase text-[10px] tracking-wider">
                          <th scope="col" className="py-3 px-4">Month</th>
                          <th scope="col" className="py-3 px-4 text-center">Orders</th>
                          <th scope="col" className="py-3 px-4 text-right">Total</th>
                          <th scope="col" className="py-3 px-4 text-right">Milk</th>
                          <th scope="col" className="py-3 px-4 text-right">Without milk</th>
                          <th scope="col" className="py-3 px-4 text-center">Milk ratio</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {monthlyAnalytics.map(item => {
                          const milkPct = item.total > 0 ? (item.milk / item.total) * 100 : 0;
                          return (
                            <tr key={item.monthKey} className="hover:bg-muted/40 transition-colors font-medium">
                              <td className="py-3 px-4 font-bold text-foreground">
                                <span className="inline-flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-yellow-500" aria-hidden />
                                  {item.monthKey}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center money text-muted-foreground">{item.count}</td>
                              <td className="py-3 px-4 text-right money text-foreground">{fmt2(item.total)}</td>
                              <td className="py-3 px-4 text-right money text-sky-600 dark:text-sky-400">{fmt2(item.milk)}</td>
                              <td className="py-3 px-4 text-right money font-bold text-emerald-600 dark:text-emerald-400">{fmt2(item.nonMilk)}</td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-center gap-2">
                                  <div className="w-16 h-2 bg-muted rounded-full overflow-hidden" role="presentation">
                                    <div className="h-full bg-sky-500" style={{ width: `${Math.min(100, milkPct)}%` }} />
                                  </div>
                                  <span className="font-mono text-[10px] font-bold text-muted-foreground w-8">{milkPct.toFixed(0)}%</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-border bg-muted/50 font-bold text-xs">
                          <td className="py-3.5 px-4 uppercase tracking-wider text-amber-700 dark:text-yellow-400">Grand total</td>
                          <td className="py-3.5 px-4 text-center money text-foreground">{overallAnalyticsTotals.orders}</td>
                          <td className="py-3.5 px-4 text-right money text-foreground">{fmt2(overallAnalyticsTotals.total)}</td>
                          <td className="py-3.5 px-4 text-right money text-sky-600 dark:text-sky-400">{fmt2(overallAnalyticsTotals.milk)}</td>
                          <td className="py-3.5 px-4 text-right money text-emerald-600 dark:text-emerald-400">{fmt2(overallAnalyticsTotals.nonMilk)}</td>
                          <td className="py-3.5 px-4 text-center money text-muted-foreground text-[11px]">{milkShare}% milk</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </Card>
              </>
            )}
          </div>
        )}

        {/* Analyze expenses dialog */}
        <Dialog open={showAnalysisModal} onOpenChange={setShowAnalysisModal} className="max-w-3xl">
          <DialogHeader className="pr-8">
            <Badge variant="outline" className="w-fit bg-yellow-400/20 text-amber-700 dark:text-yellow-300 border-yellow-400/40 text-[10px] font-bold uppercase">
              Realtime data
            </Badge>
            <DialogTitle className="text-xl flex items-center gap-2 leading-tight">
              <PieChart className="w-5 h-5 text-amber-500" /> Blinkit monthly expense analyzer
            </DialogTitle>
            <DialogDescription>
              Orders for every month, isolating milk purchases from office supplies.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Kpi label="Total spend" tone="brand" value={fmt2(overallAnalyticsTotals.total)} sub={`${overallAnalyticsTotals.orders} orders total`} />
              <Kpi label="Milk spend" tone="milk" value={fmt2(overallAnalyticsTotals.milk)} sub={`${milkShare}% of total`} />
              <Kpi label="Without milk" tone="good" value={fmt2(overallAnalyticsTotals.nonMilk)} sub="Net office supplies" />
            </div>

            {monthlyAnalytics.length === 0 ? (
              <EmptyState icon={<BarChart3 className="w-7 h-7" />} title="No data to analyze" hint="Sync Blinkit orders first." />
            ) : (
              <>
                <MonthlySpendChart data={chronologicalMonths} height={220} />
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[480px] text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border bg-muted/60 text-muted-foreground font-bold uppercase text-[10px] tracking-wider">
                          <th scope="col" className="py-2.5 px-4">Month</th>
                          <th scope="col" className="py-2.5 px-4 text-center">Orders</th>
                          <th scope="col" className="py-2.5 px-4 text-right">Total</th>
                          <th scope="col" className="py-2.5 px-4 text-right">Milk</th>
                          <th scope="col" className="py-2.5 px-4 text-right">Without milk</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {monthlyAnalytics.map(item => (
                          <tr key={item.monthKey} className="hover:bg-muted/40 transition-colors">
                            <td className="py-2.5 px-4 font-bold text-foreground">{item.monthKey}</td>
                            <td className="py-2.5 px-4 text-center money text-muted-foreground">{item.count}</td>
                            <td className="py-2.5 px-4 text-right money text-foreground">{fmt2(item.total)}</td>
                            <td className="py-2.5 px-4 text-right money text-sky-600 dark:text-sky-400">{fmt2(item.milk)}</td>
                            <td className="py-2.5 px-4 text-right money font-bold text-emerald-600 dark:text-emerald-400">{fmt2(item.nonMilk)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>

          <DialogFooter className="items-center sm:justify-between">
            <p className="flex items-center gap-2 text-muted-foreground text-xs">
              <Info className="w-4 h-4 text-amber-500 shrink-0" />
              Milk is identified by item names (Amul Taaza, Amul Moti, etc.)
            </p>
            <Button onClick={() => setShowAnalysisModal(false)} className="bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black text-xs px-6">
              Done
            </Button>
          </DialogFooter>
        </Dialog>

      </div>
    </div>
  );
}
