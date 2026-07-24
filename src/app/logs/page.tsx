'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import type { LogStatus } from '@/data/khataData';
import {
  Search, Filter, X, Plus, Trash2, ArrowLeft,
  CheckCircle2, Clock, XCircle, ChevronDown, ChevronRight,
  FileText, AlertTriangle, Info
} from 'lucide-react';

// ─── Status config ─────────────────────────────────────────
const STATUS_CONFIG: Record<LogStatus, {
  label: string; icon: React.ElementType;
  badge: string; dot: string; border: string;
}> = {
  PENDING: {
    label: 'Pending',
    icon: Clock,
    badge: 'badge bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-400',
    border: 'border-amber-300 dark:border-amber-700',
  },
  SUCCESS: {
    label: 'Success',
    icon: CheckCircle2,
    badge: 'badge bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    border: 'border-emerald-300 dark:border-emerald-700',
  },
  REJECTED: {
    label: 'Rejected',
    icon: XCircle,
    badge: 'badge bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300',
    dot: 'bg-rose-500',
    border: 'border-rose-300 dark:border-rose-700',
  },
};

// ─── Add Log Modal ─────────────────────────────────────────
function AddLogModal({
  transactionId,
  transactionTitle,
  onClose,
  onSave,
}: {
  transactionId: string;
  transactionTitle: string;
  onClose: () => void;
  onSave: (data: { status: LogStatus; note: string; reason?: string; createdBy: string }) => void;
}) {
  const [status, setStatus] = useState<LogStatus>('PENDING');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [createdBy, setCreatedBy] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    onSave({ status, note, reason: status === 'REJECTED' ? reason : undefined, createdBy: createdBy || 'Self' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="card w-full max-w-md shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 dark:text-white">Add Log Entry</h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">For: {transactionTitle}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Status selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Log Status *</label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(STATUS_CONFIG) as LogStatus[]).map(s => {
                const cfg = STATUS_CONFIG[s];
                const Icon = cfg.icon;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-bold transition-all ${
                      status === s
                        ? `${cfg.border} bg-white dark:bg-slate-900 shadow-sm`
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${status === s ? (
                      s === 'PENDING' ? 'text-amber-500' :
                      s === 'SUCCESS' ? 'text-emerald-500' : 'text-rose-500'
                    ) : 'text-slate-400'}`} />
                    <span className={status === s ? (
                      s === 'PENDING' ? 'text-amber-700 dark:text-amber-300' :
                      s === 'SUCCESS' ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                    ) : ''}>{cfg.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Note / Update *</label>
            <textarea
              required
              rows={3}
              className="input resize-none"
              placeholder={
                status === 'SUCCESS' ? 'e.g. Invoice received and verified. Payment processed.' :
                status === 'REJECTED' ? 'e.g. Item not delivered as described.' :
                'e.g. Sent to accounts team for approval.'
              }
              value={note}
              onChange={e => setNote(e.target.value)}
            />
          </div>

          {/* Rejection reason — only shown for REJECTED */}
          {status === 'REJECTED' && (
            <div className="space-y-1.5 animate-fade-in">
              <label className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Rejection Reason *
              </label>
              <textarea
                required={status === 'REJECTED'}
                rows={2}
                className="input resize-none border-rose-200 dark:border-rose-800 focus:ring-rose-400/40 focus:border-rose-400"
                placeholder="Explain why this entry was rejected..."
                value={reason}
                onChange={e => setReason(e.target.value)}
              />
            </div>
          )}

          {/* Created by */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Updated By</label>
            <input
              className="input"
              placeholder="Your name (optional, defaults to 'Self')"
              value={createdBy}
              onChange={e => setCreatedBy(e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary text-xs flex-1 justify-center">
              Cancel
            </button>
            <button type="submit" className={`text-xs flex-1 justify-center inline-flex items-center gap-2 px-4 py-2.5 font-bold rounded-xl shadow transition-all ${
              status === 'SUCCESS' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' :
              status === 'REJECTED' ? 'bg-rose-600 hover:bg-rose-700 text-white' :
              'btn-primary'
            }`}>
              <Plus className="w-4 h-4" /> Save Log
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Timeline Row ──────────────────────────────────────────
function LogTimeline({ transactionId, title }: { transactionId: string; title: string }) {
  const { getLogsForTransaction, deleteLog } = useKhata();
  const logs = getLogsForTransaction(transactionId);

  if (logs.length === 0) return (
    <p className="text-xs text-slate-400 italic py-2 pl-1">No logs yet for this entry.</p>
  );

  return (
    <div className="relative pl-5 space-y-3 mt-2">
      {/* Vertical line */}
      <div className="absolute left-1.5 top-1 bottom-1 w-px bg-slate-200 dark:bg-slate-700" />

      {logs.map((log, i) => {
        const cfg = STATUS_CONFIG[log.status];
        const Icon = cfg.icon;
        const isLast = i === logs.length - 1;

        return (
          <div key={log.id} className="relative flex gap-3 items-start group">
            {/* Dot */}
            <div className={`absolute -left-[17px] w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 shrink-0 mt-0.5 ${cfg.dot}`} />

            <div className={`flex-1 bg-white dark:bg-slate-900 border rounded-xl p-3.5 ${cfg.border} shadow-sm`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cfg.badge}><Icon className="w-3 h-3" /> {cfg.label}</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {new Date(log.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    {' · '}
                    {new Date(log.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {log.createdBy && (
                    <span className="text-[10px] text-slate-400 font-semibold">by {log.createdBy}</span>
                  )}
                </div>
                <button
                  onClick={() => deleteLog(log.id)}
                  className="shrink-0 text-slate-300 dark:text-slate-600 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">{log.note}</p>

              {log.reason && (
                <div className="mt-2 flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-800 rounded-lg px-3 py-2">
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
  const { transactions, logs, addLog } = useKhata();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LogStatus>('ALL');
  const [expandedTxn, setExpandedTxn] = useState<string | null>(null);
  const [addModalFor, setAddModalFor] = useState<{ id: string; title: string } | null>(null);

  // Only show transactions that have at least one log OR show all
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

  return (
    <div className="bg-surface-light dark:bg-surface-dark bg-grid min-h-screen">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">

        {/* ── Header ── */}
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-2">
              <Link href="/" className="hover:text-brand transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-slate-700 dark:text-slate-300">Entry Logs</span>
            </nav>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Entry Activity Logs</h1>
            <p className="section-sub mt-1">Track the status history of every expense entry — Pending, Success, or Rejected</p>
          </div>
        </div>

        {/* ── Summary pills ── */}
        <div className="flex flex-wrap gap-3">
          {[
            { status: 'ALL' as const, label: `All (${logs.length})`, color: 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200' },
            { status: 'PENDING' as LogStatus, label: `⏳ Pending (${pendingCount})`, color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300' },
            { status: 'SUCCESS' as LogStatus, label: `✓ Success (${successCount})`, color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' },
            { status: 'REJECTED' as LogStatus, label: `✗ Rejected (${rejectedCount})`, color: 'bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300' },
          ].map(item => (
            <button
              key={item.status}
              onClick={() => setStatusFilter(item.status)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border-2 ${
                statusFilter === item.status
                  ? `${item.color} border-current shadow-sm`
                  : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* ── Search ── */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            className="input pl-10"
            placeholder="Search by transaction ID, title, or vendor..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* ── Empty state ── */}
        {transactions.length === 0 && (
          <div className="card p-12 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto">
              <FileText className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-sm font-bold text-slate-600 dark:text-slate-400">No entries to log yet</p>
            <p className="text-xs text-slate-400">First log an expense entry, then you can add status logs here</p>
            <Link href="/add-entry" className="btn-primary text-xs inline-flex mx-auto">
              <Plus className="w-4 h-4" /> Log First Entry
            </Link>
          </div>
        )}

        {/* ── Transaction + Log Cards ── */}
        <div className="space-y-4">
          {filteredTxns.map(tx => {
            const isOpen = expandedTxn === tx.id;
            const latestStatus = getLatestStatus(tx.id);
            const txLogCount = logs.filter(l => l.transactionId === tx.id).length;
            const cfg = latestStatus ? STATUS_CONFIG[latestStatus] : null;

            return (
              <div key={tx.id} className="card overflow-hidden">
                {/* Transaction header */}
                <button
                  className="w-full flex items-center gap-4 p-5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  onClick={() => setExpandedTxn(isOpen ? null : tx.id)}
                >
                  {/* Status dot */}
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${cfg ? cfg.dot : 'bg-slate-300 dark:bg-slate-600'}`} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-brand">{tx.id}</span>
                      {cfg && <span className={cfg.badge}><cfg.icon className="w-3 h-3" /> {cfg.label}</span>}
                      <span className="badge-category">{tx.category}</span>
                    </div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white mt-1 truncate">{tx.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {tx.vendorName} · {tx.date} · {txLogCount} log {txLogCount === 1 ? 'entry' : 'entries'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="money font-black text-sm text-slate-900 dark:text-white">₹{tx.amount.toLocaleString()}</span>
                    <ChevronRight className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
                  </div>
                </button>

                {/* Expanded log timeline */}
                {isOpen && (
                  <div className="border-t border-slate-100 dark:border-slate-800 px-5 pt-4 pb-5 animate-fade-in">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Activity Timeline</p>
                      <button
                        onClick={() => setAddModalFor({ id: tx.id, title: tx.title })}
                        className="btn-primary text-xs px-3 py-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Log
                      </button>
                    </div>
                    <LogTimeline transactionId={tx.id} title={tx.title} />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {filteredTxns.length === 0 && transactions.length > 0 && (
          <div className="card p-10 text-center space-y-2">
            <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm text-slate-500">No entries match your filters</p>
            <button onClick={() => { setSearch(''); setStatusFilter('ALL'); }} className="text-xs text-brand font-bold hover:underline">
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* ── Add Log Modal ── */}
      {addModalFor && (
        <AddLogModal
          transactionId={addModalFor.id}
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
            setAddModalFor(null);
            setExpandedTxn(addModalFor.id);
          }}
        />
      )}
    </div>
  );
}
