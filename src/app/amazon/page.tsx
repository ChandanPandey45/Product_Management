'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDownRight, ArrowLeft, ArrowUpRight, ChevronDown, RefreshCw } from 'lucide-react';
import { useKhata } from '@/context/KhataContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SpendTrendChart } from '@/components/charts/SpendTrendChart';
import { DailySpendChart } from '@/components/charts/DailySpendChart';
import { AmazonSyncPanel } from '@/components/amazon/AmazonSyncPanel';
import { AmazonOrder, AmazonOrderList } from '@/components/amazon/AmazonOrderList';
import { PeriodFilter } from '@/components/dashboard/DashboardSections';
import { inr } from '@/components/charts/chart-utils';
import type { TransactionType } from '@/data/khataData';
import { AMAZON_CATEGORIES, amazonCategories, type AmazonCategoryKey } from '@/lib/amazonCategories';
import { periodSummary, type PeriodKey } from '@/lib/dashboardStats';
import { fetchJsonWithRetry } from '@/lib/fetchWithRetry';
import { useLocalSync } from '@/lib/useLocalSync';
import { cn } from '@/lib/utils';

type CategoryFilterKey = 'all' | AmazonCategoryKey;

function Kpi({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <Card className="space-y-1 p-5">
      <p className="text-xs font-bold text-muted-foreground">{label}</p>
      <p className="money text-2xl font-black text-foreground">{value}</p>
      <div className="text-[11px] font-medium text-muted-foreground">{children}</div>
    </Card>
  );
}

export default function AmazonPage() {
  const { transactions, isLoading } = useKhata();
  const canSync = useLocalSync();
  const [orders, setOrders] = useState<AmazonOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [syncOpen, setSyncOpen] = useState(false);
  const [category, setCategory] = useState<CategoryFilterKey>('all');

  useEffect(() => {
    const controller = new AbortController();
    fetchJsonWithRetry('/api/amazon/sync', { signal: controller.signal })
      .then(data => {
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        setLoading(false);
      })
      .catch(() => { /* left the page */ });
    return () => controller.abort();
  }, []);

  const grouped = useMemo(() => orders.map(o => ({ order: o, groups: amazonCategories(o.items) })), [orders]);
  const matching = useMemo(
    () => grouped.filter(g => category === 'all' || g.groups.includes(category)).map(g => g.order),
    [grouped, category]
  );

  // The period helpers work on ledger-shaped rows, so describe each order as a paid expense.
  const { summary, inPeriod } = useMemo(() => {
    const byId = new Map(matching.map(o => [o.orderId, o]));
    const rows = matching.map(o => ({
      id: o.orderId, type: 'EXPENSE', date: o.date, amount: o.total, paidAmount: o.total, status: 'PAID',
    })) as TransactionType[];
    const result = periodSummary(rows, period);
    return { summary: result, inPeriod: result.transactions.map(t => byId.get(t.id)!) };
  }, [matching, period]);

  const dailyEntries = useMemo(() => inPeriod.map(o => ({ date: o.date, amount: o.total })), [inPeriod]);

  // Counts follow the selected period, so each button says what it will show.
  const categoryOptions = useMemo(() => {
    const rows = grouped.map((g, i) => ({
      id: String(i), type: 'EXPENSE', date: g.order.date, amount: g.order.total, paidAmount: g.order.total, status: 'PAID',
    })) as TransactionType[];
    const visible = periodSummary(rows, period).transactions.map(t => grouped[Number(t.id)]);
    const options: { key: CategoryFilterKey; label: string }[] = [...AMAZON_CATEGORIES, { key: 'other', label: 'Other' }];
    return [
      { key: 'all' as CategoryFilterKey, label: 'All categories', count: visible.length },
      ...options
        .map(c => ({ key: c.key, label: c.label, count: visible.filter(g => g.groups.includes(c.key as AmazonCategoryKey)).length }))
        .filter(c => c.count || c.key === category),
    ];
  }, [grouped, period, category]);

  const ledger = useMemo(() => {
    const map = new Map<string, TransactionType>();
    transactions.forEach(t => {
      if (t.invoiceNo) map.set(t.invoiceNo, t);
    });
    return map;
  }, [transactions]);

  const periodLabel = period === 'all' ? 'All time' : summary.title;
  const categoryLabel = category === 'all' ? '' : categoryOptions.find(c => c.key === category)?.label ?? '';
  const largest = inPeriod.reduce<AmazonOrder | null>((top, o) => (!top || o.total > top.total ? o : top), null);
  const { previous, changePct } = summary;
  const up = (changePct ?? 0) > 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;

  return (
    <div className="bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Amazon Business</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Amazon Business Orders</h1>
            <p className="section-sub mt-1">Search, review and export your Amazon order history.</p>
          </div>
          <Button
            onClick={() => setSyncOpen(o => !o)}
            aria-expanded={syncOpen}
            aria-controls="amazon-sync"
            className="gap-2 self-start md:self-auto"
          >
            <RefreshCw className="h-4 w-4" /> Sync orders
            <ChevronDown className={cn('h-4 w-4 transition-transform', syncOpen && 'rotate-180')} />
          </Button>
        </header>

        {/* Hidden, not unmounted, so closing it does not lose a running sync or its log. */}
        <Card id="amazon-sync" className={cn('p-6', !syncOpen && 'hidden')}>
          {!canSync && (
            <p className="mb-4 text-xs font-semibold text-muted-foreground">
              This hosted app cannot open Chrome on your PC. Sync with the{' '}
              <Link href="/extension" className="font-bold text-primary hover:underline">Tranzita Sync browser extension</Link> instead.
            </p>
          )}
          <AmazonSyncPanel onDone={setOrders} />
        </Card>

        <PeriodFilter value={period} onChange={setPeriod} />

        {!loading && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Item category">
              {categoryOptions.map(c => (
                <Button
                  key={c.key}
                  size="sm"
                  variant={category === c.key ? 'default' : 'outline'}
                  aria-pressed={category === c.key}
                  onClick={() => setCategory(c.key)}
                  className="gap-1.5 text-xs"
                >
                  {c.label} <span className="money opacity-70">{c.count}</span>
                </Button>
              ))}
            </div>
            {category !== 'all' && (
              <p className="text-[11px] font-medium text-muted-foreground">
                Amazon gives one total per order, so amounts include any other items bought in the same order.
              </p>
            )}
          </div>
        )}

        {loading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading Amazon orders">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[0, 1, 2].map(i => <Skeleton key={i} className="h-[108px] rounded-2xl" />)}
            </div>
            <Skeleton className="h-[300px] rounded-2xl" />
            <Skeleton className="h-[420px] rounded-2xl" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Kpi label="Spent" value={inr(summary.spend)}>
                {previous && changePct !== null && changePct < 1000 ? (
                  <span className="flex flex-wrap items-center gap-1">
                    <span className={cn('inline-flex items-center font-bold', up ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400')}>
                      <Arrow className="h-3.5 w-3.5" aria-hidden />{up ? '+' : ''}{changePct.toFixed(0)}%
                    </span>
                    vs {inr(previous.spend)} {previous.label}
                  </span>
                ) : previous ? (
                  `${inr(previous.spend)} ${previous.label}`
                ) : (
                  periodLabel
                )}
              </Kpi>
              <Kpi label="Orders" value={String(inPeriod.length)}>
                {inPeriod.length ? `Average ${inr(summary.spend / inPeriod.length)} per order` : 'No orders in this period'}
              </Kpi>
              <Kpi label="Largest order" value={inr(largest?.total ?? 0)}>
                <p className="truncate" title={largest?.items}>{largest ? largest.items.split('|')[0] : '–'}</p>
              </Kpi>
            </div>

            <Card className="space-y-4 p-6">
              <div>
                <h2 className="section-title">Amazon spend by date</h2>
                <p className="section-sub mt-0.5">{periodLabel}{categoryLabel && ` · ${categoryLabel}`}</p>
              </div>
              <DailySpendChart entries={dailyEntries} label="Amazon spend for each date in the selected period" />
            </Card>

            {/* For "This month" the monthly view would only repeat the chart above. */}
            {!summary.daily && (
              <Card className="space-y-4 p-6">
                <div>
                  <h2 className="section-title">Amazon spend by month</h2>
                  <p className="section-sub mt-0.5">{periodLabel}{categoryLabel && ` · ${categoryLabel}`}</p>
                </div>
                {/* Bars: orders are separate purchases, with nothing in between to draw a line through. */}
                <SpendTrendChart points={summary.points} variant="bar" height={210} />
              </Card>
            )}

            <AmazonOrderList
              orders={inPeriod}
              ledger={ledger}
              ledgerReady={!isLoading}
              periodTitle={categoryLabel ? `${summary.title} · ${categoryLabel}` : summary.title}
              emptyAction={
                <Button size="sm" variant="secondary" onClick={() => { setPeriod('all'); setCategory('all'); }}>
                  Show all orders
                </Button>
              }
            />
          </>
        )}
      </div>
    </div>
  );
}
