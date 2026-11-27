'use client';

import React from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import { SpendTrendChart } from '@/components/charts/SpendTrendChart';
import { CategoryBarChart } from '@/components/charts/CategoryBarChart';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Download, ShieldCheck, TrendingUp, PieChart, AlertCircle, CheckCircle2 } from 'lucide-react';

function BudgetCard({ label, spent, limit, color }: { label: string; spent: number; limit: number; color: string }) {
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  const remaining = limit - spent;
  const isOver = pct >= 90;
  const isWarn = pct >= 75 && pct < 90;

  return (
    <div className={`card p-5 space-y-4 ${isOver ? 'border-rose-200 dark:border-rose-900/40' : isWarn ? 'border-amber-200 dark:border-amber-900/40' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-bold text-sm text-slate-900 dark:text-white">{label}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            ₹{spent.toLocaleString('en-IN')} of ₹{limit.toLocaleString('en-IN')} used
          </p>
        </div>
        {isOver ? (
          <span className="badge bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400">Over 90%</span>
        ) : isWarn ? (
          <span className="badge bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">Warning</span>
        ) : (
          <span className="badge bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">On Track</span>
        )}
      </div>

      <div className="progress-bar-track">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: isOver ? '#ef4444' : isWarn ? '#f59e0b' : '#0284c7' }}
        />
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className={`font-bold money ${isOver ? 'text-rose-600' : isWarn ? 'text-amber-600' : 'text-brand'}`}>{pct}% consumed</span>
        <span className="text-slate-500 money">₹{remaining.toLocaleString('en-IN')} left</span>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const { totalExpenses, totalGSTCredit, categoriesBudget, transactions, vendors, getVendorTransactions, isLoading } = useKhata();

  // Per-vendor totals come from the real transactions (same rule as the Vendors page);
  // the totals stored on the vendor record are not updated by syncs.
  const vendorRows = vendors.map(v => {
    let billed = 0;
    let paid = 0;
    const vTxns = getVendorTransactions(v.id);
    vTxns.forEach(t => {
      if (t.type === 'EXPENSE') {
        billed += t.amount;
        paid += t.status === 'PAID' ? t.amount : (t.paidAmount || 0);
      } else if (t.type === 'PAYMENT_OUT') {
        paid += t.amount;
      }
    });
    if (vTxns.length === 0) { billed = v.totalBilled || 0; paid = v.totalPaid || 0; }
    return { ...v, billed, paid, pending: Math.max(0, billed - paid) };
  });
  const totalBilled = vendorRows.reduce((s, v) => s + v.billed, 0);
  const totalPaid   = vendorRows.reduce((s, v) => s + v.paid, 0);
  const totalDues   = vendorRows.reduce((s, v) => s + v.pending, 0);
  const overBudgetCats = categoriesBudget.filter(c => c.currentSpend / c.monthlyLimit >= 0.9).length;

  const categoryTotals = categoriesBudget.map(cat => ({
    ...cat,
    pct: Math.round((cat.currentSpend / cat.monthlyLimit) * 100),
  })).sort((a, b) => b.currentSpend - a.currentSpend);

  return (
    <div className="bg-surface-light dark:bg-surface-dark bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">

        {/* ── Header ── */}
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-2">
              <Link href="/" className="hover:text-brand transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-slate-700 dark:text-slate-300">Reports</span>
            </nav>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Financial Reports & Budget Audit</h1>
            <p className="section-sub mt-1">Category spend analytics, budget compliance, and vendor financial summary</p>
          </div>
          <button
            onClick={() => window.print()}
            className="btn-primary text-xs"
          >
            <Download className="w-4 h-4" /> Print / Save as PDF
          </button>
        </div>

        {/* ── GST Hero — Commented out for now ── */}
        {/*
        <div className="bg-hero-gradient rounded-3xl p-7 md:p-10 shadow-xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 blob-brand pointer-events-none" />
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
            <div className="md:col-span-2 space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/30 backdrop-blur-sm">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span className="text-[11px] font-bold text-amber-200 uppercase tracking-wider">GST Input Tax Credit (ITC) — 18%</span>
              </div>
              <h2 className="text-3xl font-black text-white">
                Claimable Credit: <span className="money">₹{Math.round(totalGSTCredit).toLocaleString('en-IN')}</span>
              </h2>
              <p className="text-sm text-slate-300 max-w-lg">
                Calculated at 18% GST across all office supply invoices.
                File this report with your accounting team for GSTR-3B submissions.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Gross Invoice Value', value: `₹${Math.round(totalExpenses + totalGSTCredit).toLocaleString('en-IN')}`, sub: 'inc. GST' },
                { label: 'Net Expense (ex-GST)', value: `₹${totalExpenses.toLocaleString('en-IN')}`, sub: 'base amount' },
                { label: 'Total GST Paid', value: `₹${Math.round(totalGSTCredit).toLocaleString('en-IN')}`, sub: 'reclaimable' },
                { label: 'Transactions', value: transactions.length.toString(), sub: 'total entries' },
              ].map(item => (
                <div key={item.label} className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
                  <p className="text-[10px] font-semibold text-slate-400">{item.label}</p>
                  <p className="money font-black text-white text-lg mt-0.5">{item.value}</p>
                  <p className="text-[10px] text-slate-400">{item.sub}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
        */}

        {isLoading ? (
          <div className="space-y-6" aria-busy="true" aria-label="Loading reports">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Skeleton className="h-[330px] w-full" />
              <Skeleton className="h-[330px] w-full" />
            </div>
            <Skeleton className="h-80 w-full" />
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {[0, 1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-36 w-full" />)}
            </div>
          </div>
        ) : (<>
        {/* ── Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6 space-y-4">
            <div>
              <h2 className="section-title">Monthly Spending Trend</h2>
              <p className="section-sub mt-0.5">Total expenses per month, last 6 months</p>
            </div>
            <SpendTrendChart transactions={transactions} />
          </div>
          <div className="card p-6 space-y-4">
            <div>
              <h2 className="section-title">Spend by Category</h2>
              <p className="section-sub mt-0.5">This month, highest first</p>
            </div>
            <CategoryBarChart data={categoriesBudget} />
          </div>
        </div>

        {/* ── Vendor Financial Summary ── */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="section-title">Vendor Financial Summary</h2>
              <p className="section-sub mt-0.5">Aggregate billing, payments, and outstanding dues</p>
            </div>
            <TrendingUp className="w-5 h-5 text-brand" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Total Billed', value: totalBilled, color: 'text-slate-900 dark:text-white', bg: 'bg-slate-100 dark:bg-slate-800' },
              { label: 'Total Paid', value: totalPaid, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
              { label: 'Outstanding Dues', value: totalDues, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-900/20' },
            ].map(item => (
              <div key={item.label} className={`${item.bg} rounded-2xl p-5 text-center`}>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{item.label}</p>
                <p className={`money-lg ${item.color} mt-2`}>₹{item.value.toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <th className="table-th">Vendor</th>
                  <th className="table-th">Category</th>
                  <th className="table-th text-right">Billed</th>
                  <th className="table-th text-right">Paid</th>
                  <th className="table-th text-right">Balance</th>
                  <th className="table-th text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {vendorRows.map(v => (
                  <tr key={v.id} className="table-row">
                    <td className="table-td font-semibold text-slate-900 dark:text-white">{v.name}</td>
                    <td className="table-td"><span className="badge-category">{v.category}</span></td>
                    <td className="table-td text-right money">₹{v.billed.toLocaleString('en-IN')}</td>
                    <td className="table-td text-right money text-emerald-600">₹{v.paid.toLocaleString('en-IN')}</td>
                    <td className={`table-td text-right money font-bold ${v.pending > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}`}>
                      {v.pending > 0 ? `₹${v.pending.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="table-td text-center">
                      {v.pending <= 0
                        ? <span className="badge-paid inline-flex"><CheckCircle2 className="w-3 h-3" /> Settled</span>
                        : <span className="badge-pending inline-flex"><AlertCircle className="w-3 h-3" /> Due</span>
                      }
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Category Budget Analysis ── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="section-title">Category Monthly Budget Analysis</h2>
              <p className="section-sub mt-0.5">
                {overBudgetCats > 0
                  ? <span className="text-rose-500 font-semibold">{overBudgetCats} categories approaching limit</span>
                  : 'All categories within budget limits'
                }
              </p>
            </div>
            <PieChart className="w-5 h-5 text-brand" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {categoryTotals.map(cat => (
              <BudgetCard
                key={cat.category}
                label={cat.category}
                spent={cat.currentSpend}
                limit={cat.monthlyLimit}
                color={cat.color}
              />
            ))}
          </div>
        </div>
        </>)}

      </div>
    </div>
  );
}
