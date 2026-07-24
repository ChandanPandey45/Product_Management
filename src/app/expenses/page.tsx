'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  Search, Download, Plus, Trash2, ArrowLeft, X, ClipboardList
} from 'lucide-react';

const CATEGORIES = [
  'ALL', 'Pantry & Beverages', 'Stationery & Paper',
  'Electronics & IT', 'Cleaning & Housekeeping',
  'Furniture & Breakroom', 'Utilities & Maintenance',
];

export default function ExpensesPage() {
  const { transactions, deleteTransaction } = useKhata();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>('date_desc');

  const filtered = useMemo(() => {
    let list = [...transactions];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.vendorName.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        (t.invoiceNo && t.invoiceNo.toLowerCase().includes(q))
      );
    }

    if (statusFilter !== 'ALL') list = list.filter(t => t.status === statusFilter);
    if (categoryFilter !== 'ALL') list = list.filter(t => t.category === categoryFilter);

    switch (sortBy) {
      case 'date_asc':   list.sort((a, b) => a.date.localeCompare(b.date)); break;
      case 'date_desc':  list.sort((a, b) => b.date.localeCompare(a.date)); break;
      case 'amount_asc': list.sort((a, b) => a.amount - b.amount); break;
      case 'amount_desc':list.sort((a, b) => b.amount - a.amount); break;
    }

    return list;
  }, [transactions, search, statusFilter, categoryFilter, sortBy]);

  const totalFiltered = filtered.reduce((s, t) => s + t.amount, 0);

  return (
    <div className="bg-surface-light dark:bg-surface-dark bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* ── Page Header ── */}
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-2">
              <Link href="/" className="hover:text-brand transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-slate-700 dark:text-slate-300">Expense Ledger</span>
            </nav>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Expense Ledger
              <span className="ml-2 text-base font-semibold text-slate-400">({filtered.length} entries)</span>
            </h1>
            <p className="section-sub mt-1">Complete record of all office supply purchases, payments &amp; credits</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => alert('Exporting...')}
              className="btn-secondary text-xs"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            <Link href="/add-entry" className="btn-primary text-xs">
              <Plus className="w-4 h-4" /> Log Expense
            </Link>
          </div>
        </div>

        {/* ── Filters Bar ── */}
        <div className="card p-4">
          <div className="flex flex-col md:flex-row gap-3 items-start md:items-center">
            {/* Search */}
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by title, vendor, invoice number..."
                className="input pl-10"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Status tabs */}
            <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold gap-0.5 shrink-0">
              {(['ALL', 'PAID', 'PENDING'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-lg transition-all ${
                    statusFilter === s
                      ? 'bg-white dark:bg-slate-900 shadow text-slate-900 dark:text-white'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
                >
                  {s === 'ALL' ? 'All' : s === 'PAID' ? '✓ Paid' : '⏳ Pending'}
                </button>
              ))}
            </div>

            {/* Category filter */}
            <select
              value={categoryFilter}
              onChange={e => setCategoryFilter(e.target.value)}
              className="select text-xs w-full md:w-48 shrink-0"
            >
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
              ))}
            </select>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="select text-xs w-full md:w-44 shrink-0"
            >
              <option value="date_desc">Latest First</option>
              <option value="date_asc">Oldest First</option>
              <option value="amount_desc">Highest Amount</option>
              <option value="amount_asc">Lowest Amount</option>
            </select>
          </div>
        </div>

        {/* ── Summary Strip ── */}
        <div className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl px-5 py-3 text-xs font-semibold">
          <span className="text-slate-500 dark:text-slate-400">{filtered.length} transactions matching filters</span>
          <span className="money text-sm text-slate-900 dark:text-white">Total: ₹{totalFiltered.toLocaleString()}</span>
        </div>

        {/* ── Transactions Table ── */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40">
                  <th className="table-th">Ref ID</th>
                  <th className="table-th">Date</th>
                  <th className="table-th">Description</th>
                  <th className="table-th">Category</th>
                  <th className="table-th">Vendor</th>
                  <th className="table-th text-right">Amount</th>
                  {/* <th className="table-th text-right">GST (18%)</th> */}
                  <th className="table-th text-center">Status</th>
                  <th className="table-th text-center">Mode</th>
                  <th className="table-th text-center">Logs</th>
                  <th className="table-th text-right">Delete</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-16 text-center">
                      <div className="space-y-2">
                        <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                        <p className="text-sm text-slate-400">No transactions match your filters</p>
                        <button onClick={() => { setSearch(''); setStatusFilter('ALL'); setCategoryFilter('ALL'); }} className="text-xs text-brand font-semibold hover:underline">
                          Clear filters
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : filtered.map((tx) => (
                  <tr key={tx.id} className="table-row">
                    <td className="table-td">
                      <span className="money text-xs font-bold text-brand">{tx.id}</span>
                    </td>
                    <td className="table-td whitespace-nowrap text-slate-500">{tx.date}</td>
                    <td className="table-td">
                      <p className="font-semibold text-slate-900 dark:text-white text-sm">{tx.title}</p>
                      {tx.notes && <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{tx.notes}</p>}
                      {tx.invoiceNo && <p className="text-[10px] text-slate-400 mt-0.5 font-mono">{tx.invoiceNo}</p>}
                    </td>
                    <td className="table-td">
                      <span className="badge-category">{tx.category}</span>
                    </td>
                    <td className="table-td font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{tx.vendorName}</td>
                    <td className="table-td text-right">
                      <span className="money font-black text-sm text-slate-900 dark:text-white">₹{tx.amount.toLocaleString()}</span>
                    </td>
                    {/* <td className="table-td text-right">
                      <span className="money text-xs text-amber-600 dark:text-amber-400">+₹{tx.gstAmount.toLocaleString()}</span>
                    </td> */}
                    <td className="table-td text-center">
                      <span className={tx.status === 'PAID' ? 'badge-paid' : 'badge-pending'}>
                        {tx.status === 'PAID' ? '✓ Paid' : '⏳ Pending'}
                      </span>
                    </td>
                    <td className="table-td text-center">
                      <span className="badge bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 normal-case text-[10px]">
                        {tx.paymentMode.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="table-td text-center">
                      <Link
                        href="/logs"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-brand hover:bg-brand/10 transition-colors"
                        title="View / Add Logs"
                      >
                        <ClipboardList className="w-3.5 h-3.5" /> Logs
                      </Link>
                    </td>
                    <td className="table-td text-right">
                      <button
                        onClick={() => {
                          if (confirm(`Delete transaction ${tx.id}?`)) deleteTransaction(tx.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
