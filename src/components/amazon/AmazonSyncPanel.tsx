'use client';

import React, { useState } from 'react';
import { Play, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useKhata } from '@/context/KhataContext';
import { SYNC_START_DATE } from '@/lib/syncCsv';

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

interface Props {
  /** Called with the full order list after a sync finishes. */
  onDone?: (orders: any[]) => void;
}

export function AmazonSyncPanel({ onDone }: Props) {
  const { refreshTransactions } = useKhata();
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState('');
  const [from, setFrom] = useState(SYNC_START_DATE);
  const [to, setTo] = useState(() => iso(new Date()));

  const preset = (p: 'all' | '30d' | 'month' | 'year') => {
    const now = new Date();
    if (p === 'all') { setFrom(SYNC_START_DATE); setTo(iso(now)); return; }
    if (p === '30d') { const s = new Date(now); s.setDate(now.getDate() - 29); setFrom(iso(s)); setTo(iso(now)); return; }
    if (p === 'month') { setFrom(iso(new Date(now.getFullYear(), now.getMonth(), 1))); setTo(iso(now)); return; }
    setFrom(iso(new Date(now.getFullYear(), 0, 1))); setTo(iso(now));
  };

  const invalid = !!from && !!to && from > to;

  const sync = async () => {
    setRunning(true);
    setLog('Starting Amazon sync. If Amazon asks you to sign in, do it in the Chrome window that opens (up to 3 minutes)...');
    try {
      const res = await fetch('/api/amazon/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to }),
      });
      const data = await res.json();
      setLog([data.message, data.stdout, data.stderr && `[errors]\n${data.stderr}`].filter(Boolean).join('\n\n'));
      if (data.success) toast.success(data.message);
      else toast.error(data.message || 'Amazon sync failed');
      if (data.success) {
        if (Array.isArray(data.orders)) onDone?.(data.orders);
        try {
          await refreshTransactions();
        } catch (error) {
          console.error('Failed to refresh ledger after Amazon sync:', error);
          toast.error('Sync succeeded, but the ledger could not be refreshed.');
        }
      }
    } catch (e: any) {
      setLog(`Sync failed: ${e?.message || e}`);
      toast.error('Amazon sync failed');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-4">
      <fieldset disabled={running} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Date range</legend>
          <div className="flex flex-wrap gap-1.5">
            {([['all', 'Jun 2026 → now'], ['30d', 'Last 30 days'], ['month', 'This month'], ['year', 'This year']] as const).map(([k, label]) => (
              <Button key={k} type="button" variant="secondary" size="sm" onClick={() => preset(k)} className="text-[11px]">
                {label}
              </Button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <label className="space-y-1 text-[11px] font-bold text-muted-foreground">
            From
            <Input type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} />
          </label>
          <label className="space-y-1 text-[11px] font-bold text-muted-foreground">
            To
            <Input type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} />
          </label>
        </div>
        <p className={`text-[11px] font-medium ${invalid ? 'text-destructive' : 'text-muted-foreground'}`}>
          {invalid
            ? '"From" must be on or before "To".'
            : 'Only orders not saved yet are added. Saved orders are never changed or removed.'}
        </p>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={sync} disabled={running || invalid} className="gap-2 font-bold">
          {running ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {running ? 'Syncing Amazon…' : from || to ? 'Sync Selected Range' : 'Sync Amazon Orders'}
        </Button>
        <span className="text-[11px] text-muted-foreground font-medium">
          Uses the same automation Chrome window as Blinkit. Sign in to Amazon there once.
        </span>
      </div>
      {log && (
        <pre className="max-h-56 overflow-auto rounded-xl bg-muted/60 border border-border p-3 text-[11px] leading-relaxed whitespace-pre-wrap">{log}</pre>
      )}
    </div>
  );
}
