'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Download, Milk, RefreshCw, Search } from 'lucide-react';
import { useKhata } from '@/context/KhataContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { SpendTrendChart } from '@/components/charts/SpendTrendChart';
import { DailySpendChart } from '@/components/charts/DailySpendChart';
import { GyanSyncPanel } from '@/components/gyan/GyanSyncPanel';
import { PeriodFilter } from '@/components/dashboard/DashboardSections';
import { inr } from '@/components/charts/chart-utils';
import type { TransactionType } from '@/data/khataData';
import { periodSummary, type PeriodKey } from '@/lib/dashboardStats';
import { downloadCSV } from '@/lib/excelExport';
import { isGyanEntry } from '@/lib/gyan';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 20;

const itemsOf = (t: TransactionType) => t.notes?.split('Items: ')[1] || t.title;

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card className="space-y-1 p-5">
      <p className="text-xs font-bold text-muted-foreground">{label}</p>
      <p className="money text-2xl font-black text-foreground">{value}</p>
      <p className="text-[11px] font-medium text-muted-foreground">{sub}</p>
    </Card>
  );
}

function DeliveryList({ entries, periodTitle }: { entries: TransactionType[]; periodTitle: string }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () => entries.filter(t => !q || itemsOf(t).toLowerCase().includes(q)).sort((a, b) => b.date.localeCompare(a.date)),
    [entries, q]
  );

  const exportCsv = () =>
    downloadCSV(
      `gyan-fresh-orders-${new Date().toLocaleDateString('en-CA')}`,
      ['Date', 'Items', 'Total', 'Reference'],
      shown.map(t => [t.date, itemsOf(t), t.amount, t.invoiceNo ?? ''])
    );

  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="section-title">Deliveries</h2>
          <p className="section-sub mt-0.5" role="status">
            {shown.length} {shown.length === 1 ? 'day' : 'days'} · {inr(shown.reduce((s, t) => s + t.amount, 0))} · {periodTitle}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE_SIZE); }} placeholder="Search item" aria-label="Search deliveries" className="pl-9" />
          </div>
          <Button variant="outline" className="gap-2 text-xs" onClick={exportCsv} disabled={!shown.length}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Milk className="mb-2 h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="text-sm font-bold text-foreground">
            {entries.length ? 'No deliveries match your search' : `No Gyan Fresh deliveries in ${periodTitle}`}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {entries.length ? 'Try another item name.' : 'Pick a longer period, or sync your orders.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {shown.slice(0, limit).map(t => (
            <li key={t.id} className="flex items-start gap-3 py-3 first:pt-0">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-muted-foreground">{longDate(t.date)}</p>
                <p className="mt-0.5 break-words text-sm font-semibold text-foreground">{itemsOf(t)}</p>
              </div>
              <p className="money shrink-0 text-sm font-black text-foreground sm:text-base">{inr(t.amount)}</p>
            </li>
          ))}
        </ul>
      )}

      {shown.length > limit && (
        <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE_SIZE)}>Show more</Button>
      )}
    </Card>
  );
}

export default function GyanPage() {
  const { transactions, isLoading } = useKhata();
  const [period, setPeriod] = useState<PeriodKey>('all');
  const [syncToggled, setSyncToggled] = useState<boolean | null>(null);

  const entries = useMemo(() => transactions.filter(t => t.type === 'EXPENSE' && isGyanEntry(t)), [transactions]);
  const summary = useMemo(() => periodSummary(entries, period), [entries, period]);
  const inPeriod = summary.transactions;
  const dailyEntries = useMemo(() => inPeriod.map(t => ({ date: t.date, amount: t.amount })), [inPeriod]);

  // Open on arrival when there is nothing to show yet. Decided once, so saving does not close it.
  useEffect(() => {
    if (!isLoading) setSyncToggled(open => open ?? entries.length === 0);
  }, [isLoading, entries.length]);
  const syncOpen = !!syncToggled;
  const periodLabel = period === 'all' ? 'All time' : summary.title;

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Gyan Fresh</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Gyan Fresh Orders</h1>
            <p className="section-sub mt-1">Milk and dairy deliveries, one expense per delivery day.</p>
          </div>
          <Button onClick={() => setSyncToggled(!syncOpen)} aria-expanded={syncOpen} aria-controls="gyan-sync" className="gap-2 self-start md:self-auto">
            <RefreshCw className="h-4 w-4" /> Sync orders
            <ChevronDown className={cn('h-4 w-4 transition-transform', syncOpen && 'rotate-180')} />
          </Button>
        </header>

        {/* Hidden, not unmounted, so closing it does not lose a running sync. */}
        <Card id="gyan-sync" className={cn('p-6', !syncOpen && 'hidden')}>
          <GyanSyncPanel />
        </Card>

        <PeriodFilter value={period} onChange={setPeriod} />

        {isLoading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading Gyan Fresh orders">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[0, 1, 2].map(i => <Skeleton key={i} className="h-[108px] rounded-2xl" />)}
            </div>
            <Skeleton className="h-[300px] rounded-2xl" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Kpi label="Spent" value={inr(summary.spend)} sub={periodLabel} />
              <Kpi label="Delivery days" value={String(inPeriod.length)} sub="Days with a delivery" />
              <Kpi label="Average per delivery day" value={inr(inPeriod.length ? summary.spend / inPeriod.length : 0)} sub={periodLabel} />
            </div>

            <Card className="space-y-4 p-6">
              <div>
                <h2 className="section-title">Gyan Fresh spend by date</h2>
                <p className="section-sub mt-0.5">{periodLabel}</p>
              </div>
              <DailySpendChart entries={dailyEntries} label="Gyan Fresh spend for each date in the selected period" />
            </Card>

            {/* For "This month" the monthly view would only repeat the chart above. */}
            {!summary.daily && (
              <Card className="space-y-4 p-6">
                <div>
                  <h2 className="section-title">Gyan Fresh spend by month</h2>
                  <p className="section-sub mt-0.5">{periodLabel}</p>
                </div>
                <SpendTrendChart points={summary.points} variant="bar" height={210} />
              </Card>
            )}

            <DeliveryList key={period} entries={inPeriod} periodTitle={summary.title} />
          </>
        )}
      </div>
    </div>
  );
}
