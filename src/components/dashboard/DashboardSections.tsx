'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, CheckCircle2, Clock,
  FileText, AlertOctagon, Plus, Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SpendTrendChart } from '@/components/charts/SpendTrendChart';
import { inr } from '@/components/charts/chart-utils';
import type { CategoryBudget, TransactionType, VendorType } from '@/data/khataData';
import { PERIODS, spendBySource, type PeriodKey, type PeriodSummary } from '@/lib/dashboardStats';
import { cn } from '@/lib/utils';

const shortDate = (iso: string) => {
  const [y, m, d] = (iso || '').split('-').map(Number);
  return y && m && d
    ? new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : iso;
};

function SectionHeader({ title, sub, href, linkLabel, children }: {
  title: string;
  sub: string;
  href?: string;
  linkLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="section-title">{title}</h2>
        <p className="section-sub mt-0.5">{sub}</p>
      </div>
      {children}
      {href && (
        <Button asChild variant="ghost" size="sm" className="shrink-0 gap-1 text-primary">
          <Link href={href}>{linkLabel} <ArrowRight className="h-3.5 w-3.5" /></Link>
        </Button>
      )}
    </div>
  );
}

// ─── Period filter ─────────────────────────────────────────
export function PeriodFilter({ value, onChange }: { value: PeriodKey; onChange: (v: PeriodKey) => void }) {
  return (
    <div
      className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-border/60 bg-muted p-1 text-xs font-bold"
      role="group"
      aria-label="Time period"
    >
      {PERIODS.map(p => (
        <button
          key={p.key}
          type="button"
          aria-pressed={value === p.key}
          onClick={() => onChange(p.key)}
          className={cn(
            'rounded-lg px-3 py-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === p.key ? 'bg-card text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}

// ─── Period spend + trend ──────────────────────────────────
export function SpendOverview({ summary }: { summary: PeriodSummary }) {
  const { changePct, previous } = summary;
  const up = (changePct ?? 0) > 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;

  return (
    <Card className="flex flex-col gap-5 p-6">
      <div className="space-y-2">
        <p className="text-xs font-bold text-muted-foreground">
          Spent {summary.key === 'all' ? '' : 'in '}{summary.title}
        </p>
        <p className="money text-4xl font-black text-foreground sm:text-5xl">{inr(summary.spend)}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground">
          {previous && (changePct === null ? (
            <span>No spend {previous.label}</span>
          ) : changePct >= 1000 ? (
            // A percentage this large says little; the two amounts say it better.
            <span>vs {inr(previous.spend)} {previous.label}</span>
          ) : (
            <span className="flex items-center gap-1.5">
              <span className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-bold',
                up
                  ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                  : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              )}>
                <Arrow className="h-3.5 w-3.5" aria-hidden />
                {up ? '+' : ''}{changePct.toFixed(0)}%
              </span>
              vs {inr(previous.spend)} {previous.label}
            </span>
          ))}
          <span>{summary.count} {summary.count === 1 ? 'expense' : 'expenses'}</span>
        </div>
      </div>

      <div className="mt-auto">
        <p className="mb-2 text-[11px] font-bold text-muted-foreground">{summary.daily ? 'Spend by day' : 'Spend by month'}</p>
        <SpendTrendChart points={summary.points} variant={summary.daily ? 'bar' : 'area'} height={230} />
      </div>
    </Card>
  );
}

// ─── Headline balances ─────────────────────────────────────
function Stat({ label, value, sub, href }: { label: string; value: string; sub: string; href: string }) {
  return (
    <Link href={href} className="group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <Card className="flex h-full flex-col justify-center gap-1 p-5 group-hover:border-primary/40">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-muted-foreground">{label}</p>
          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
        </div>
        <p className="money text-2xl font-black text-foreground">{value}</p>
        <p className="text-[11px] font-medium text-muted-foreground">{sub}</p>
      </Card>
    </Link>
  );
}

export function BalanceStats({ outstanding, outstandingLoading, vendors, youWillGive, youWillGet }: {
  outstanding: { pendingAmount: number; pendingCount: number } | null;
  outstandingLoading: boolean;
  vendors: VendorType[];
  youWillGive: number;
  youWillGet: number;
}) {
  const owed = vendors.filter(v => v.pendingBalance > 0).length;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
      {/* Vendor balances are what is outstanding today, whatever period is selected. */}
      <Stat
        label="You will give"
        value={inr(youWillGive)}
        sub={owed ? `Due now to ${owed} ${owed === 1 ? 'vendor' : 'vendors'}` : 'No vendor dues right now'}
        href="/vendors"
      />
      <Stat label="You will get" value={inr(youWillGet)} sub="Credit held with vendors right now" href="/vendors" />
      <Stat
        label="Pending bills"
        value={outstanding ? inr(outstanding.pendingAmount) : outstandingLoading ? 'Loading…' : 'Unavailable'}
        sub={outstanding
          ? `${outstanding.pendingCount} unpaid ${outstanding.pendingCount === 1 ? 'bill' : 'bills'}, all dates`
          : outstandingLoading ? 'Loading fruit register' : 'Could not load fruit register'}
        href="/fruits"
      />
    </div>
  );
}

// ─── Where the money goes ──────────────────────────────────
export function SourceBreakdown({ summary }: { summary: PeriodSummary }) {
  const rows = useMemo(() => spendBySource(summary.transactions), [summary.transactions]);
  const total = rows.reduce((s, r) => s + r.total, 0);

  return (
    <Card className="space-y-5 p-6">
      <SectionHeader title="Where the money goes" sub={`Spend by source, ${summary.title}`} />

      {/* Share bar: the tiles below name every segment, so colour is never the only cue. */}
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        {total > 0 && rows.filter(r => r.total > 0).map(r => (
          <div
            key={r.key}
            title={`${r.label}: ${inr(r.total)}`}
            className="h-full min-w-[4px]"
            style={{ flexGrow: r.total, flexBasis: 0, background: r.color }}
          />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {rows.map(r => (
          <Link
            key={r.key}
            href={r.href}
            className="rounded-xl border border-border/70 p-4 transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: r.color }} aria-hidden />
              {r.label}
              <span className="ml-auto font-semibold text-muted-foreground">
                {total > 0 ? `${Math.round((r.total / total) * 100)}%` : '–'}
              </span>
            </div>
            <p className="money mt-2 text-xl font-black text-foreground">{inr(r.total)}</p>
            <p className="text-[11px] font-medium text-muted-foreground">
              {r.count} {r.count === 1 ? 'entry' : 'entries'}
            </p>
          </Link>
        ))}
      </div>
    </Card>
  );
}

// ─── Recent activity ───────────────────────────────────────
export function RecentTransactions({ transactions, period }: { transactions: TransactionType[]; period: string }) {
  // Newest purchase date first; the API order reflects when rows were imported.
  const recent = useMemo(
    () => [...transactions].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6),
    [transactions]
  );

  return (
    <Card className="space-y-4 p-6">
      <SectionHeader title="Recent transactions" sub={`Latest purchases and payments, ${period}`} href="/expenses" linkLabel="View all" />

      {recent.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <FileText className="mb-3 h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="text-sm font-bold text-foreground">No transactions in this period</p>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">Pick a longer period, or log an office expense</p>
          <Button asChild size="sm" className="gap-2">
            <Link href="/add-entry"><Plus className="h-4 w-4" /> Log entry</Link>
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {recent.map(tx => (
            <li key={tx.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="w-14 shrink-0 text-xs font-bold text-muted-foreground">{shortDate(tx.date)}</div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground" title={tx.title}>{tx.title}</p>
                <p className="truncate text-xs font-medium text-muted-foreground">{tx.vendorName} · {tx.category}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="money text-sm font-black text-foreground">{inr(tx.amount)}</p>
                {tx.status !== 'PAID' && (
                  <Badge variant="warning" className="mt-1 gap-1 text-[10px]">
                    <Clock className="h-3 w-3" aria-hidden /> {tx.status === 'PARTIAL' ? 'Partial' : 'Pending'}
                  </Badge>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ─── Budgets ───────────────────────────────────────────────
export function BudgetList({ budgets, summary }: { budgets: CategoryBudget[]; summary: PeriodSummary }) {
  // Limits are monthly, so a longer period gets that many months of budget.
  const rows = budgets
    .map(b => {
      const used = summary.transactions
        .filter(t => t.type === 'EXPENSE' && t.category === b.category)
        .reduce((s, t) => s + t.amount, 0);
      const cap = b.monthlyLimit * summary.months;
      return { category: b.category, used, cap, pct: cap ? (used / cap) * 100 : 0 };
    })
    .sort((a, b) => b.pct - a.pct);
  const spent = rows.reduce((s, r) => s + r.used, 0);
  const limit = rows.reduce((s, r) => s + r.cap, 0);

  return (
    <Card className="space-y-4 p-6">
      <SectionHeader title="Budgets" sub={`${inr(spent)} of ${inr(limit)} used`} href="/reports" linkLabel="Report" />
      <p className="text-[11px] font-medium text-muted-foreground">
        {summary.months === 1 ? 'Monthly limits.' : `Each limit is the monthly budget × ${summary.months} months.`}
      </p>
      <ul className="space-y-4">
        {rows.map(r => {
          const over = r.used > r.cap;
          const near = !over && r.pct >= 75;
          const Icon = over ? AlertOctagon : near ? AlertTriangle : null;
          return (
            <li key={r.category} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="truncate font-bold text-foreground">{r.category}</span>
                <span className="shrink-0 font-semibold text-muted-foreground">{Math.round(r.pct)}%</span>
              </div>
              <div
                role="progressbar"
                aria-label={`${r.category} budget used`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(100, Math.round(r.pct))}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={cn('h-full rounded-full', over ? 'bg-rose-500' : near ? 'bg-amber-500' : 'bg-primary')}
                  style={{ width: `${Math.min(100, r.pct)}%` }}
                />
              </div>
              <p className={cn(
                'flex items-center gap-1 text-[11px] font-medium',
                over ? 'font-bold text-rose-600 dark:text-rose-400' : near ? 'font-bold text-amber-600 dark:text-amber-400' : 'text-muted-foreground'
              )}>
                {Icon && <Icon className="h-3 w-3" aria-hidden />}
                {over
                  ? `Over by ${inr(r.used - r.cap)}`
                  : `${inr(r.cap - r.used)} left of ${inr(r.cap)}`}
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// ─── Vendor dues ───────────────────────────────────────────
export function VendorDues({ vendors, onPay }: { vendors: VendorType[]; onPay: (v: VendorType) => void }) {
  const due = vendors.filter(v => v.pendingBalance > 0).sort((a, b) => b.pendingBalance - a.pendingBalance);

  return (
    <Card className="space-y-4 p-6">
      <SectionHeader title="Vendor dues" sub="Outstanding balances, largest first" href="/vendors" linkLabel="All vendors" />

      {vendors.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center">
          <Users className="mb-3 h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="text-sm font-bold text-foreground">No vendors added yet</p>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">Add your office supply vendors to track dues</p>
          <Button asChild variant="secondary" size="sm" className="gap-2">
            <Link href="/vendors"><Plus className="h-4 w-4" /> Add first vendor</Link>
          </Button>
        </div>
      ) : due.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-4 text-xs font-bold text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
          All {vendors.length} {vendors.length === 1 ? 'vendor is' : 'vendors are'} settled.
        </p>
      ) : (
        <ul className="divide-y divide-border/70">
          {due.map(v => (
            <li key={v.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-foreground">{v.name}</p>
                <p className="money text-sm text-rose-600 dark:text-rose-400">{inr(v.pendingBalance)}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => onPay(v)} aria-label={`Pay dues to ${v.name}`}>
                Pay
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
