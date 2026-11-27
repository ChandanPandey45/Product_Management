'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Copy, Download, ExternalLink, Package, Search, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { inr } from '@/components/charts/chart-utils';
import type { TransactionType } from '@/data/khataData';
import { downloadCSV } from '@/lib/excelExport';
import { cn } from '@/lib/utils';

export interface AmazonOrder {
  orderId: string;
  date: string; // YYYY-MM-DD ('' if unknown)
  total: number;
  items: string;
  status: string;
  url: string;
}

type SortKey = 'newest' | 'oldest' | 'highest' | 'lowest';

const PAGE_SIZE = 20;

const SORTS: Record<SortKey, (a: AmazonOrder, b: AmazonOrder) => number> = {
  newest: (a, b) => (b.date || '').localeCompare(a.date || ''),
  oldest: (a, b) => (a.date || '').localeCompare(b.date || ''),
  highest: (a, b) => b.total - a.total,
  lowest: (a, b) => a.total - b.total,
};

const toDate = (iso: string) => {
  const [y, m, d] = (iso || '').split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};
const monthTitle = (key: string) =>
  toDate(`${key}-01`)?.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) ?? 'Date unknown';

// Product names often contain "|" themselves, so only the first part is a reliable headline.
const headline = (items: string) => items.split('|')[0].trim() || 'Amazon order';

function OrderRow({ order, entry, ledgerReady, open, onToggle }: {
  order: AmazonOrder;
  entry?: TransactionType;
  ledgerReady: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const date = toDate(order.date);
  const title = headline(order.items);
  const rest = order.items.slice(order.items.indexOf('|') + 1).trim();
  const hasRest = order.items.includes('|') && !!rest;
  const panelId = `order-${order.orderId}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.orderId);
      toast.success('Order ID copied');
    } catch {
      toast.error('Could not copy the order ID');
    }
  };

  return (
    <li className={cn('rounded-2xl border bg-card transition-colors', open ? 'border-primary/40' : 'border-border/70')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 rounded-2xl p-3.5 text-left hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-4"
      >
        <span className="flex w-11 shrink-0 flex-col items-center rounded-xl bg-muted py-1.5">
          <span className="money text-base leading-tight text-foreground">{date ? date.getDate() : '–'}</span>
          <span className="text-[10px] font-bold uppercase text-muted-foreground">
            {date ? date.toLocaleDateString('en-IN', { month: 'short' }) : ''}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-sm font-bold text-foreground sm:line-clamp-1">{title}</span>
          {hasRest && <span className="mt-0.5 hidden truncate text-xs text-muted-foreground sm:block">{rest}</span>}
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-muted-foreground">
            {entry && <Badge variant="secondary" className="text-[10px]">{entry.category}</Badge>}
            {ledgerReady && !entry && <Badge variant="warning" className="text-[10px]">Not in ledger</Badge>}
            {order.status && (
              <span className="inline-flex items-center gap-1">
                <Truck className="h-3 w-3" aria-hidden /> {order.status}
              </span>
            )}
          </span>
        </span>
        <span className="money shrink-0 text-sm font-black text-foreground sm:text-base">{inr(order.total)}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div id={panelId} className="space-y-3 border-t border-border/70 p-4">
          <div>
            <p className="text-[11px] font-bold text-muted-foreground">Items</p>
            <p className="mt-1 break-words text-sm leading-relaxed text-foreground">{order.items}</p>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-[11px] font-bold text-muted-foreground">Order ID</dt>
              <dd className="money mt-0.5 break-all text-foreground">{order.orderId}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold text-muted-foreground">Ordered on</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {date ? date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown'}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold text-muted-foreground">Order total</dt>
              <dd className="money mt-0.5 text-foreground">{inr(order.total)}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold text-muted-foreground">Ledger</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {!ledgerReady ? 'Checking…' : entry ? `${inr(entry.amount)} · ${entry.status === 'PAID' ? 'Paid' : 'Pending'}` : 'Not saved'}
              </dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            {order.url && (
              <Button asChild size="sm" className="gap-1.5">
                <a href={order.url} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" /> Open on Amazon
                </a>
              </Button>
            )}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={copy}>
              <Copy className="h-3.5 w-3.5" /> Copy order ID
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

export function AmazonOrderList({ orders, ledger, ledgerReady, periodTitle, emptyAction }: {
  /** Orders in the selected period. */
  orders: AmazonOrder[];
  /** Ledger entries by Amazon order id. */
  ledger: Map<string, TransactionType>;
  ledgerReady: boolean;
  periodTitle: string;
  /** Shown when the period has no orders at all. */
  emptyAction?: React.ReactNode;
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders
      .filter(o => !q || o.items.toLowerCase().includes(q) || o.orderId.toLowerCase().includes(q))
      .sort(SORTS[sort]);
  }, [orders, query, sort]);

  useEffect(() => { setPage(1); }, [query, sort, periodTitle]);

  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const total = shown.reduce((s, o) => s + o.total, 0);

  // Month headings only make sense in date order. Their totals cover all pages.
  const byDate = sort === 'newest' || sort === 'oldest';
  const groups: { key: string; rows: AmazonOrder[] }[] = [];
  rows.forEach(o => {
    const key = byDate ? (o.date || '').slice(0, 7) : 'all';
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(o);
    else groups.push({ key, rows: [o] });
  });

  const exportCsv = () =>
    downloadCSV(
      `amazon-orders-${new Date().toLocaleDateString('en-CA')}`,
      ['Date', 'Order ID', 'Items', 'Category', 'Total', 'Status', 'URL'],
      shown.map(o => [o.date, o.orderId, o.items, ledger.get(o.orderId)?.category ?? '', o.total, o.status, o.url])
    );

  return (
    <Card className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="section-title">Orders</h2>
          <p className="section-sub mt-0.5" role="status">
            {shown.length} {shown.length === 1 ? 'order' : 'orders'} · {inr(total)} · {periodTitle}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search item or order ID"
              aria-label="Search orders"
              className="px-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Select
            ariaLabel="Sort orders"
            value={sort}
            onValueChange={v => setSort(v as SortKey)}
            className="sm:w-44"
            options={[
              { value: 'newest', label: 'Newest first' },
              { value: 'oldest', label: 'Oldest first' },
              { value: 'highest', label: 'Highest amount' },
              { value: 'lowest', label: 'Lowest amount' },
            ]}
          />
          <Button variant="outline" className="gap-2 text-xs" onClick={exportCsv} disabled={!shown.length}>
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Package className="mb-2 h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="text-sm font-bold text-foreground">
            {orders.length ? 'No orders match your search' : `No Amazon orders in ${periodTitle}`}
          </p>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">
            {orders.length ? 'Try another item name or order ID.' : 'Pick a longer period, or sync to fetch new orders.'}
          </p>
          {orders.length ? (
            <Button variant="secondary" size="sm" onClick={() => setQuery('')}>Clear search</Button>
          ) : emptyAction}
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map(group => {
            const month = byDate ? shown.filter(o => (o.date || '').slice(0, 7) === group.key) : [];
            return (
              <section key={group.key} className="space-y-2">
                {byDate && (
                  <div className="flex items-baseline justify-between gap-3 px-1">
                    <h3 className="text-xs font-extrabold text-foreground">{monthTitle(group.key)}</h3>
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      {month.length} {month.length === 1 ? 'order' : 'orders'} · <span className="money">{inr(month.reduce((s, o) => s + o.total, 0))}</span>
                    </p>
                  </div>
                )}
                <ul className="space-y-2">
                  {group.rows.map(o => (
                    <OrderRow
                      key={o.orderId}
                      order={o}
                      entry={ledger.get(o.orderId)}
                      ledgerReady={ledgerReady}
                      open={openId === o.orderId}
                      onToggle={() => setOpenId(id => (id === o.orderId ? null : o.orderId))}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-between gap-3 pt-1 text-xs font-semibold text-muted-foreground" aria-label="Order pages">
          <span>
            {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, shown.length)} of {shown.length}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
            <span>Page {current} of {pages}</span>
            <Button variant="outline" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
          </div>
        </nav>
      )}
    </Card>
  );
}
