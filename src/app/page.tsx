'use client';

import React from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  TrendingUp, TrendingDown,
  ArrowRight, Download, Plus, FileText, Users, BarChart3,
  Clock, CheckCircle2, Wallet, ReceiptText
  // ShieldCheck, AlertCircle  // GST — commented out for now
} from 'lucide-react';
import { BlinkitIntegrationModal } from '@/components/blinkit/BlinkitIntegrationModal';

// ─── Stat KPI Card ────────────────────────────────────────
function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  variant = 'default',
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ElementType;
  variant?: 'default' | 'rose' | 'emerald' | 'amber';
}) {
  const variants = {
    default: {
      wrapper: 'border-slate-200/80 dark:border-slate-800/80',
      icon: 'bg-brand/10 text-brand dark:text-tranzita-400',
      value: 'text-slate-900 dark:text-white',
    },
    rose: {
      wrapper: 'border-rose-200/60 dark:border-rose-900/40',
      icon: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
      value: 'text-rose-600 dark:text-rose-400',
    },
    emerald: {
      wrapper: 'border-emerald-200/60 dark:border-emerald-900/40',
      icon: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
      value: 'text-emerald-600 dark:text-emerald-400',
    },
    amber: {
      wrapper: 'border-amber-200/60 dark:border-amber-900/40',
      icon: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
      value: 'text-amber-600 dark:text-amber-400',
    },
  };

  const v = variants[variant];

  return (
    <div className={`bg-white dark:bg-slate-900 rounded-2xl border ${v.wrapper} shadow-card p-6 hover:shadow-md transition-shadow duration-200`}>
      <div className="flex items-start justify-between mb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</p>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${v.icon}`}>
          <Icon className="w-4.5 h-4.5" />
        </div>
      </div>
      <p className={`money-lg ${v.value} mb-1`}>{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{sub}</p>
    </div>
  );
}

// ─── Budget Progress Bar ───────────────────────────────────
function BudgetBar({ label, spent, limit }: { label: string; spent: number; limit: number }) {
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  const color = pct > 90 ? '#ef4444' : pct > 75 ? '#f59e0b' : '#0284c7';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-300">{label}</span>
        <span className="font-mono text-slate-500 dark:text-slate-400">
          ₹{spent.toLocaleString()} / ₹{limit.toLocaleString()}
        </span>
      </div>
      <div className="progress-bar-track">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span style={{ color }}>{pct}% used</span>
        <span>{100 - pct}% remaining</span>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────
export default function DashboardPage() {
  const {
    transactions,
    vendors,
    categoriesBudget,
    totalExpenses,
    totalYouWillGive,
    totalYouWillGet,
    // totalGSTCredit,  // GST — commented out for now
    settleVendorPayment,
  } = useKhata();

  const paidTxns   = transactions.filter(t => t.status === 'PAID').length;
  const pendingTxns = transactions.filter(t => t.status === 'PENDING').length;
  const [isBlinkitOpen, setIsBlinkitOpen] = React.useState(false);

  return (
    <div className="bg-surface-light dark:bg-surface-dark bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">

        {/* ── Hero Banner ── */}
        <div className="relative overflow-hidden bg-hero-gradient rounded-3xl p-7 md:p-10 shadow-xl">
          {/* Blob decoration */}
          <div className="absolute top-0 right-0 w-72 h-72 blob-brand rounded-full pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-48 h-48 bg-radial-blue rounded-full opacity-20 pointer-events-none" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse-slow" />
                <span className="text-[11px] font-bold text-white/80 uppercase tracking-wider">Live Ledger</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
                Workplace Expense<br />
                <span className="text-gradient">& Vendor Khata</span>
              </h1>
              <p className="text-sm text-slate-300 max-w-md">
                Track office supply spending, pending vendor balances, and category budgets.
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold text-slate-300 pt-1">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {paidTxns} Paid</span>
                <span className="text-slate-600">·</span>
                <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-amber-400" /> {pendingTxns} Pending</span>
                <span className="text-slate-600">·</span>
                <span className="flex items-center gap-1.5"><ReceiptText className="w-3.5 h-3.5 text-tranzita-300" /> {transactions.length} Total</span>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <button
                onClick={() => setIsBlinkitOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-105"
              >
                <span className="w-4 h-4 rounded-full bg-slate-950 text-amber-400 text-[10px] font-black flex items-center justify-center">b</span>
                <span>⚡ Blinkit Sync</span>
              </button>
              <button
                onClick={() => alert('Exporting report...')}
                className="btn-secondary text-xs gap-2"
              >
                <Download className="w-4 h-4" /> Export
              </button>
              <Link href="/add-entry" className="btn-primary text-xs gap-2">
                <Plus className="w-4 h-4" /> Log Entry
              </Link>
            </div>
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <StatCard
            label="Total Office Spend"
            value={`₹${totalExpenses.toLocaleString()}`}
            sub="All supply requisitions"
            icon={Wallet}
          />
          <StatCard
            label="You Will Give"
            value={`₹${totalYouWillGive.toLocaleString()}`}
            sub="Net 30 dues to vendors"
            icon={TrendingUp}
            variant="rose"
          />
          <StatCard
            label="You Will Get"
            value={`₹${totalYouWillGet.toLocaleString()}`}
            sub="Outstanding credits"
            icon={TrendingDown}
            variant="emerald"
          />
          {/* GST Credit card — commented out for now
          <StatCard
            label="GST Credit (18%)"
            value={`₹${Math.round(totalGSTCredit).toLocaleString()}`}
            sub="Claimable ITC amount"
            icon={ShieldCheck}
            variant="amber"
          />
          */}
        </div>

        {/* ── Main Content Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left: Transactions + Vendors */}
          <div className="lg:col-span-8 space-y-6">

            {/* Recent Transactions */}
            <div className="card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="section-title">Recent Transactions</h2>
                  <p className="section-sub mt-0.5">Latest office supply purchases & vendor payments</p>
                </div>
                <Link href="/expenses" className="text-xs font-bold text-brand hover:text-brand-hover flex items-center gap-1 transition-colors">
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-2">
                {transactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                      <FileText className="w-6 h-6 text-slate-400" />
                    </div>
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No transactions yet</p>
                    <p className="text-xs text-slate-400 mt-1 mb-4">Start by logging your first office expense</p>
                    <Link href="/add-entry" className="btn-primary text-xs">
                      <Plus className="w-4 h-4" /> Log First Entry
                    </Link>
                  </div>
                ) : transactions.slice(0, 5).map((tx, i) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/30 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors duration-150 group"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-black ${
                        tx.type === 'EXPENSE' ? 'bg-brand/10 text-brand' :
                        tx.type === 'PAYMENT_OUT' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' :
                        'bg-purple-100 dark:bg-purple-900/30 text-purple-600'
                      }`}>
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{tx.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {tx.vendorName} · {tx.date}
                        </p>
                        <span className="badge-category mt-1 inline-flex">{tx.category}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      <p className="money font-black text-sm text-slate-900 dark:text-white">₹{tx.amount.toLocaleString()}</p>
                      <span className={tx.status === 'PAID' ? 'badge-paid mt-1 inline-flex' : 'badge-pending mt-1 inline-flex'}>
                        {tx.status === 'PAID' ? '✓ Paid' : '⏳ Pending'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Vendor Dues */}
            <div className="card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="section-title">Vendor Pending Dues</h2>
                  <p className="section-sub mt-0.5">Supplier balances &amp; outstanding payments</p>
                </div>
                <Link href="/vendors" className="text-xs font-bold text-brand hover:text-brand-hover flex items-center gap-1 transition-colors">
                  All vendors <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-3">
                {vendors.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                      <Users className="w-6 h-6 text-slate-400" />
                    </div>
                    <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No vendors added yet</p>
                    <p className="text-xs text-slate-400 mt-1 mb-4">Add your office supply vendors to track dues</p>
                    <Link href="/vendors" className="btn-secondary text-xs">
                      <Plus className="w-4 h-4" /> Add First Vendor
                    </Link>
                  </div>
                ) : vendors.map((v) => (
                  <div key={v.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/30">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{v.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{v.category} · GSTIN: {v.gstin}</p>
                    </div>
                    <div className="flex items-center gap-4 ml-4 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Balance</p>
                        <p className={`money font-black text-sm ${
                          v.pendingBalance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'
                        }`}>
                          {v.pendingBalance > 0 ? `₹${v.pendingBalance.toLocaleString()}` : 'Settled'}
                        </p>
                      </div>
                      {v.pendingBalance > 0 && (
                        <button
                          onClick={() => {
                            const amt = prompt(`Pay dues to ${v.name}:`, v.pendingBalance.toString());
                            if (amt && !isNaN(Number(amt))) {
                              settleVendorPayment(v.id, Number(amt), 'UPI');
                            }
                          }}
                          className="btn-danger text-xs px-3 py-1.5"
                        >
                          Pay Now
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Budgets + Quick Actions */}
          <div className="lg:col-span-4 space-y-5">

            {/* Category Budgets */}
            <div className="card p-6 space-y-5">
              <div>
                <h2 className="section-title">Monthly Budgets</h2>
                <p className="section-sub mt-0.5">Category spend vs. limits</p>
              </div>
              <div className="space-y-5">
                {categoriesBudget.map((cat) => (
                  <BudgetBar
                    key={cat.category}
                    label={cat.category}
                    spent={cat.currentSpend}
                    limit={cat.monthlyLimit}
                  />
                ))}
              </div>
              <Link href="/reports" className="btn-secondary w-full text-xs justify-center">
                <BarChart3 className="w-4 h-4" /> Full Budget Analytics
              </Link>
            </div>

            {/* Quick Actions */}
            <div className="card p-6 space-y-3">
              <h2 className="section-title">Quick Actions</h2>
              <div className="grid grid-cols-1 gap-2.5">
                {[
                  { href: '/add-entry', icon: Plus, label: 'Log Office Expense', color: 'text-brand' },
                  { href: '/expenses', icon: FileText, label: 'View Expense Ledger', color: 'text-indigo-600 dark:text-indigo-400' },
                  { href: '/vendors', icon: Users, label: 'Manage Vendor Parties', color: 'text-amber-600 dark:text-amber-400' },
                  { href: '/reports', icon: BarChart3, label: 'Financial & Budget Reports', color: 'text-emerald-600 dark:text-emerald-400' },
                ].map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 hover:border-brand/30 hover:bg-brand/5 dark:hover:bg-brand/5 transition-all duration-200 group"
                  >
                    <action.icon className={`w-4 h-4 ${action.color} group-hover:scale-110 transition-transform`} />
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{action.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <BlinkitIntegrationModal
        isOpen={isBlinkitOpen}
        onClose={() => setIsBlinkitOpen(false)}
      />
    </div>
  );
}
