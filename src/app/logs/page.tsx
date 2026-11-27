'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useKhata } from '@/context/KhataContext';
import type { LogStatus } from '@/data/khataData';
import {
  Search, X, Plus, Trash2, ArrowLeft,
  CheckCircle2, Clock, XCircle, ChevronRight,
  FileText, AlertTriangle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

// ─── Status config ─────────────────────────────────────────
const STATUS_CONFIG: Record<LogStatus, {
  label: string; icon: React.ElementType;
  variant: 'warning' | 'success' | 'destructive';
  dot: string; border: string; text: string; activeBg: string;
}> = {
  PENDING: {
    label: 'Pending', icon: Clock, variant: 'warning',
    dot: 'bg-amber-500', border: 'border-amber-500/40', text: 'text-amber-600 dark:text-amber-400', activeBg: 'bg-amber-500/10',
  },
  SUCCESS: {
    label: 'Success', icon: CheckCircle2, variant: 'success',
    dot: 'bg-emerald-500', border: 'border-emerald-500/40', text: 'text-emerald-600 dark:text-emerald-400', activeBg: 'bg-emerald-500/10',
  },
  REJECTED: {
    label: 'Rejected', icon: XCircle, variant: 'destructive',
    dot: 'bg-rose-500', border: 'border-rose-500/40', text: 'text-rose-600 dark:text-rose-400', activeBg: 'bg-rose-500/10',
  },
};

const textareaCls =
  'flex w-full rounded-xl border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ring-offset-background transition-all duration-200 resize-none';

function StatusBadge({ status }: { status: LogStatus }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;
  return (
    <Badge variant={cfg.variant === 'destructive' ? 'outline' : cfg.variant} className={`gap-1 ${cfg.variant === 'destructive' ? 'border-rose-500/30 bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold' : ''}`}>
      <Icon className="w-3 h-3" /> {cfg.label}
    </Badge>
  );
}

// ─── Add Log Modal ─────────────────────────────────────────
function AddLogModal({
  transactionTitle,
  onClose,
  onSave,
}: {
  transactionTitle: string;
  onClose: () => void;
  onSave: (data: { status: LogStatus; note: string; reason?: string; createdBy: string }) => void;
}) {
  const [status, setStatus] = useState<LogStatus>('PENDING');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [createdBy, setCreatedBy] = useState('');
  const [errors, setErrors] = useState<{ note?: string; reason?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!note.trim()) errs.note = 'Please add a note describing this update.';
    if (status === 'REJECTED' && !reason.trim()) errs.reason = 'A rejection reason is required.';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSave({ status, note, reason: status === 'REJECTED' ? reason : undefined, createdBy: createdBy || 'Self' });
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogHeader>
        <DialogTitle>Add Log Entry</DialogTitle>
        <DialogDescription className="truncate">For: {transactionTitle}</DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4 mt-2" noValidate>
        {/* Status selector */}
        <div>
          <span id="log-status-label" className="block text-xs font-bold text-foreground mb-1.5">
            Log Status <span className="text-destructive" aria-hidden>*</span>
          </span>
          <div role="radiogroup" aria-labelledby="log-status-label" className="grid grid-cols-3 gap-2">
            {(Object.keys(STATUS_CONFIG) as LogStatus[]).map(s => {
              const cfg = STATUS_CONFIG[s];
              const Icon = cfg.icon;
              const active = status === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setStatus(s)}
                  className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active ? `${cfg.border} ${cfg.activeBg} ${cfg.text}` : 'border-border text-muted-foreground hover:border-primary/40'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Note */}
        <div>
          <label htmlFor="log-note" className="block text-xs font-bold text-foreground mb-1.5">
            Note / Update <span className="text-destructive" aria-hidden>*</span>
          </label>
          <textarea
            id="log-note"
            rows={3}
            className={textareaCls}
            aria-invalid={!!errors.note}
            aria-describedby={errors.note ? 'log-note-err' : undefined}
            placeholder={
              status === 'SUCCESS' ? 'e.g. Invoice received and verified. Payment processed.' :
              status === 'REJECTED' ? 'e.g. Item not delivered as described.' :
              'e.g. Sent to accounts team for approval.'
            }
            value={note}
            onChange={e => { setNote(e.target.value); setErrors(x => ({ ...x, note: undefined })); }}
          />
          {errors.note && <p id="log-note-err" role="alert" className="text-[11px] font-semibold text-destructive mt-1">{errors.note}</p>}
        </div>

        {/* Rejection reason */}
        {status === 'REJECTED' && (
          <div className="animate-fade-in">
            <label htmlFor="log-reason" className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 mb-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Rejection Reason <span aria-hidden>*</span>
            </label>
            <textarea
              id="log-reason"
              rows={2}
              className={`${textareaCls} border-rose-500/40`}
              aria-invalid={!!errors.reason}
              aria-describedby={errors.reason ? 'log-reason-err' : undefined}
              placeholder="Explain why this entry was rejected..."
              value={reason}
              onChange={e => { setReason(e.target.value); setErrors(x => ({ ...x, reason: undefined })); }}
            />
            {errors.reason && <p id="log-reason-err" role="alert" className="text-[11px] font-semibold text-destructive mt-1">{errors.reason}</p>}
          </div>
        )}

        {/* Created by */}
        <div>
          <label htmlFor="log-by" className="block text-xs font-bold text-foreground mb-1.5">Updated By</label>
          <Input
            id="log-by"
            placeholder="Your name (optional, defaults to 'Self')"
            value={createdBy}
            onChange={e => setCreatedBy(e.target.value)}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" className="gap-1.5 font-bold">
            <Plus className="w-4 h-4" /> Save Log
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

// ─── Timeline Row ──────────────────────────────────────────
function LogTimeline({ transactionId, onDelete }: { transactionId: string; onDelete: (id: string) => void }) {
  const { getLogsForTransaction } = useKhata();
  const logs = getLogsForTransaction(transactionId);

  if (logs.length === 0) return (
    <p className="text-xs text-muted-foreground italic py-2 pl-1">No logs yet for this entry. Use &quot;Add Log&quot; to record the first update.</p>
  );

  return (
    <div className="relative pl-5 space-y-3 mt-2">
      <div className="absolute left-1.5 top-1 bottom-1 w-px bg-border" />

      {logs.map((log) => {
        const cfg = STATUS_CONFIG[log.status];

        return (
          <div key={log.id} className="relative flex gap-3 items-start group">
            <div className={`absolute -left-[17px] w-3.5 h-3.5 rounded-full border-2 border-background shrink-0 mt-0.5 ${cfg.dot}`} />

            <div className={`flex-1 min-w-0 bg-card border rounded-xl p-3.5 ${cfg.border} shadow-xs`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={log.status} />
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {new Date(log.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    {' · '}
                    {new Date(log.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {log.createdBy && (
                    <span className="text-[10px] text-muted-foreground font-semibold">by {log.createdBy}</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onDelete(log.id)}
                  aria-label="Delete log entry"
                  className="shrink-0 h-7 w-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>

              <p className="text-xs text-foreground/90 mt-2 leading-relaxed break-words">{log.note}</p>

              {log.reason && (
                <div className="mt-2 flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span><b>Rejection Reason:</b> {log.reason}</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Main Logs Page ────────────────────────────────────────
export default function LogsPage() {
  const { transactions, logs, addLog, deleteLog, isLoading } = useKhata();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LogStatus>('ALL');
  const [expandedTxn, setExpandedTxn] = useState<string | null>(null);
  const [addModalFor, setAddModalFor] = useState<{ id: string; title: string } | null>(null);
  const [logToDelete, setLogToDelete] = useState<string | null>(null);

  const filteredTxns = useMemo(() => {
    return transactions.filter(tx => {
      const matchSearch = !search.trim() ||
        tx.title.toLowerCase().includes(search.toLowerCase()) ||
        tx.id.toLowerCase().includes(search.toLowerCase()) ||
        tx.vendorName.toLowerCase().includes(search.toLowerCase());

      const txLogs = logs.filter(l => l.transactionId === tx.id);
      const matchStatus = statusFilter === 'ALL' || txLogs.some(l => l.status === statusFilter);

      return matchSearch && matchStatus;
    });
  }, [transactions, logs, search, statusFilter]);

  const getLatestStatus = (txId: string): LogStatus | null => {
    const txLogs = logs.filter(l => l.transactionId === txId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return txLogs[0]?.status ?? null;
  };

  const pendingCount  = logs.filter(l => l.status === 'PENDING').length;
  const successCount  = logs.filter(l => l.status === 'SUCCESS').length;
  const rejectedCount = logs.filter(l => l.status === 'REJECTED').length;

  const filterTabs: { status: 'ALL' | LogStatus; label: string }[] = [
    { status: 'ALL', label: `All (${logs.length})` },
    { status: 'PENDING', label: `⏳ Pending (${pendingCount})` },
    { status: 'SUCCESS', label: `✓ Success (${successCount})` },
    { status: 'REJECTED', label: `✗ Rejected (${rejectedCount})` },
  ];

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* ── Header ── */}
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Entry Logs</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Entry Activity Logs</h1>
            <p className="section-sub mt-1">Track the status history of every expense entry — Pending, Success, or Rejected</p>
          </div>
        </div>

        {/* ── Filters ── */}
        <Card className="p-4 border-border space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              aria-label="Search entries"
              className="pl-10"
              placeholder="Search by transaction ID, title, or vendor..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div role="tablist" aria-label="Filter by log status" className="flex flex-wrap gap-1 bg-muted p-1 rounded-xl border border-border/50 text-xs font-bold w-fit max-w-full">
            {filterTabs.map(item => (
              <button
                key={item.status}
                role="tab"
                aria-selected={statusFilter === item.status}
                onClick={() => setStatusFilter(item.status)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  statusFilter === item.status
                    ? 'bg-card shadow-xs text-primary font-extrabold border border-border/80'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </Card>

        {/* ── Loading ── */}
        {isLoading && (
          <div className="space-y-4">
            {[0, 1, 2, 3].map(i => (
              <Card key={i} className="p-5 flex items-center gap-4">
                <Skeleton className="h-3 w-3 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-5 w-16" />
              </Card>
            ))}
          </div>
        )}

        {/* ── Empty state ── */}
        {!isLoading && transactions.length === 0 && (
          <Card className="p-12 text-center space-y-3 border-border">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto">
              <FileText className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-sm font-bold text-foreground">No entries to log yet</p>
            <p className="text-xs text-muted-foreground">First log an expense entry, then you can add status logs here</p>
            <Link href="/add-entry" className="inline-block">
              <Button size="sm" className="text-xs gap-2 font-bold">
                <Plus className="w-4 h-4" /> Log First Entry
              </Button>
            </Link>
          </Card>
        )}

        {/* ── Transaction + Log Cards ── */}
        {!isLoading && (
          <div className="space-y-4">
            {filteredTxns.map(tx => {
              const isOpen = expandedTxn === tx.id;
              const latestStatus = getLatestStatus(tx.id);
              const txLogCount = logs.filter(l => l.transactionId === tx.id).length;
              const cfg = latestStatus ? STATUS_CONFIG[latestStatus] : null;

              return (
                <Card key={tx.id} className="overflow-hidden border-border">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    className="w-full flex items-center gap-4 p-4 sm:p-5 text-left hover:bg-accent/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                    onClick={() => setExpandedTxn(isOpen ? null : tx.id)}
                  >
                    <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${cfg ? cfg.dot : 'bg-muted-foreground/40'}`} />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="money text-xs font-black text-primary">{tx.id}</span>
                        {latestStatus && <StatusBadge status={latestStatus} />}
                        <Badge variant="secondary">{tx.category}</Badge>
                      </div>
                      <p className="font-semibold text-sm text-foreground mt-1 truncate">{tx.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {tx.vendorName} · {tx.date} · {txLogCount} log {txLogCount === 1 ? 'entry' : 'entries'}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="money font-black text-sm text-foreground">₹{tx.amount.toLocaleString('en-IN')}</span>
                      <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-border px-4 sm:px-5 pt-4 pb-5 animate-fade-in">
                      <div className="flex items-center justify-between mb-4 gap-2">
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Activity Timeline</p>
                        <Button
                          size="sm"
                          onClick={() => setAddModalFor({ id: tx.id, title: tx.title })}
                          className="text-xs gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Log
                        </Button>
                      </div>
                      <LogTimeline transactionId={tx.id} onDelete={setLogToDelete} />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {!isLoading && filteredTxns.length === 0 && transactions.length > 0 && (
          <Card className="p-10 text-center space-y-2 border-border">
            <Search className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="text-sm font-bold text-foreground">No entries match your filters</p>
            <button onClick={() => { setSearch(''); setStatusFilter('ALL'); }} className="text-xs text-primary font-bold hover:underline">
              Clear filters
            </button>
          </Card>
        )}
      </div>

      {/* ── Delete log confirm ── */}
      <ConfirmDialog
        open={!!logToDelete}
        title="Delete this log entry?"
        description="This log update will be permanently removed from the entry's timeline."
        onCancel={() => setLogToDelete(null)}
        onConfirm={() => {
          if (logToDelete) {
            deleteLog(logToDelete);
            toast.success('Log entry deleted');
          }
          setLogToDelete(null);
        }}
      />

      {/* ── Add Log Modal ── */}
      {addModalFor && (
        <AddLogModal
          transactionTitle={addModalFor.title}
          onClose={() => setAddModalFor(null)}
          onSave={data => {
            addLog({
              transactionId: addModalFor.id,
              status: data.status,
              note: data.note,
              reason: data.reason,
              createdBy: data.createdBy,
              createdAt: new Date().toISOString(),
            });
            toast.success('Log entry added');
            setAddModalFor(null);
            setExpandedTxn(addModalFor.id);
          }}
        />
      )}
    </div>
  );
}
