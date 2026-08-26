'use client';

import React from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  TrendingUp, TrendingDown,
  ArrowRight, Download, Plus, FileText, Users, BarChart3,
  Clock, CheckCircle2, Wallet, ReceiptText, Sparkles
} from 'lucide-react';
import { BlinkitIntegrationModal } from '@/components/blinkit/BlinkitIntegrationModal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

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
      border: 'border-primary/20',
      iconBg: 'bg-primary/10 text-primary',
      valueColor: 'text-foreground',
    },
    rose: {
      border: 'border-rose-500/30',
      iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
      valueColor: 'text-rose-600 dark:text-rose-400',
    },
    emerald: {
      border: 'border-emerald-500/30',
      iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
      valueColor: 'text-emerald-600 dark:text-emerald-400',
    },
    amber: {
      border: 'border-amber-500/30',
      iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
      valueColor: 'text-amber-600 dark:text-amber-400',
    },
  };

  const v = variants[variant];

  return (
    <Card className={`p-6 border ${v.border} shadow-sm hover:shadow-md transition-all duration-200 hover:scale-[1.01]`}>
      <div className="flex items-start justify-between mb-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">{label}</p>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${v.iconBg} shadow-sm`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <p className={`money-lg ${v.valueColor} mb-1`}>{value}</p>
      <p className="text-xs text-muted-foreground font-medium">{sub}</p>
    </Card>
  );
}

// ─── Budget Progress Bar ───────────────────────────────────
function BudgetBar({ label, spent, limit }: { label: string; spent: number; limit: number }) {
  const pct = Math.min(100, Math.round((spent / limit) * 100));
  const isHigh = pct > 90;
  const isMed = pct > 75;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-foreground">{label}</span>
        <span className="font-mono text-xs font-semibold text-muted-foreground">
          ₹{spent.toLocaleString()} / ₹{limit.toLocaleString()}
        </span>
      </div>
      <div className="progress-bar-track">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isHigh ? 'bg-rose-500' : isMed ? 'bg-amber-500' : 'bg-primary'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
        <span className={isHigh ? 'text-rose-500 font-bold' : isMed ? 'text-amber-500 font-bold' : 'text-primary font-bold'}>
          {pct}% spent
        </span>
        <span>{100 - pct}% budget left</span>
      </div>
    </div>
  );
}

// ─── Main Dashboard Page ───────────────────────────────────
export default function DashboardPage() {
  const {
    transactions,
    vendors,
    categoriesBudget,
    totalExpenses,
    totalYouWillGive,
    totalYouWillGet,
    settleVendorPayment,
  } = useKhata();

  const paidTxns   = transactions.filter(t => t.status === 'PAID').length;
  const pendingTxns = transactions.filter(t => t.status === 'PENDING').length;
  const [isBlinkitOpen, setIsBlinkitOpen] = React.useState(false);

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">

        {/* ── Executive Hero Banner ── */}
        <div className="relative overflow-hidden rounded-3xl bg-slate-950 text-white p-7 md:p-10 shadow-2xl border border-border">
          {/* Ambient Glows */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3">
              <Badge variant="outline" className="gap-2 px-3 py-1 bg-white/10 text-white border-white/20 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider">Tranzita Enterprise Ledger</span>
              </Badge>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-tight tracking-tight">
                Workplace Expense<br />
                <span className="bg-gradient-to-r from-primary via-sky-400 to-amber-300 bg-clip-text text-transparent">
                  & Vendor Khata System
                </span>
              </h1>
              <p className="text-sm text-slate-300 max-w-md font-medium">
                Track office supply requisitions, vendor credit lines, and monthly departmental budgets in real-time.
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold text-slate-300 pt-1">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> {paidTxns} Paid</span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-amber-400" /> {pendingTxns} Pending</span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1.5"><ReceiptText className="w-4 h-4 text-primary" /> {transactions.length} Total Logs</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <button
                onClick={() => setIsBlinkitOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all hover:scale-105"
              >
                <span className="w-4 h-4 rounded-full bg-slate-950 text-amber-400 text-[10px] font-black flex items-center justify-center">b</span>
                <span>⚡ Blinkit Sync</span>
              </button>
              <Button
                variant="outline"
                onClick={() => alert('Exporting report...')}
                className="border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-white text-xs gap-2"
              >
                <Download className="w-4 h-4" /> Export Ledger
              </Button>
              <Link href="/add-entry">
                <Button size="default" className="text-xs gap-2 shadow-brand font-bold">
                  <Plus className="w-4 h-4" /> Log Entry
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* ── Stat KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <StatCard
            label="Total Office Spend"
            value={`₹${totalExpenses.toLocaleString()}`}
            sub="All supply requisitions logged"
            icon={Wallet}
            variant="default"
          />
          <StatCard
            label="You Will Give"
            value={`₹${totalYouWillGive.toLocaleString()}`}
            sub="Net 30 dues to vendor partners"
            icon={TrendingUp}
            variant="rose"
          />
          <StatCard
            label="You Will Get"
            value={`₹${totalYouWillGet.toLocaleString()}`}
            sub="Outstanding credit balances"
            icon={TrendingDown}
            variant="emerald"
          />
        </div>

        {/* ── Main Content Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left: Recent Transactions + Vendor Dues */}
          <div className="lg:col-span-8 space-y-6">

            {/* Recent Transactions */}
            <Card className="p-6 space-y-5 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="section-title">Recent Transactions</h2>
                  <p className="section-sub mt-0.5">Latest office supply purchases & vendor payments</p>
                </div>
                <Link href="/expenses">
                  <Button variant="ghost" size="sm" className="text-xs text-primary gap-1 font-bold">
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>

              <div className="space-y-2">
                {transactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                      <FileText className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-bold text-foreground">No transactions yet</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">Start by logging your first office expense</p>
                    <Link href="/add-entry">
                      <Button size="sm" className="gap-2 text-xs">
                        <Plus className="w-4 h-4" /> Log First Entry
                      </Button>
                    </Link>
                  </div>
                ) : (
                  transactions.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-4 rounded-xl border border-border/70 bg-card hover:bg-muted/40 transition-all duration-150 group shadow-xs"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-sm font-black ${
                          tx.type === 'EXPENSE' ? 'bg-primary/15 text-primary' :
                          tx.type === 'PAYMENT_OUT' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' :
                          'bg-purple-500/15 text-purple-600 dark:text-purple-400'
                        }`}>
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">{tx.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 font-medium">
                            {tx.vendorName} • {tx.date}
                          </p>
                          <Badge variant="secondary" className="mt-1 text-[9px] font-bold">
                            {tx.category}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        <p className="money font-black text-sm text-foreground">₹{tx.amount.toLocaleString()}</p>
                        <div className="mt-1">
                          {tx.status === 'PAID' ? (
                            <Badge variant="success">✓ Paid</Badge>
                          ) : (
                            <Badge variant="warning">⏳ Pending</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Vendor Pending Dues */}
            <Card className="p-6 space-y-5 border-border">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="section-title">Vendor Pending Dues</h2>
                  <p className="section-sub mt-0.5">Supplier balances & outstanding payments</p>
                </div>
                <Link href="/vendors">
                  <Button variant="ghost" size="sm" className="text-xs text-primary gap-1 font-bold">
                    All vendors <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>

              <div className="space-y-3">
                {vendors.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                      <Users className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-bold text-foreground">No vendors added yet</p>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">Add your office supply vendors to track dues</p>
                    <Link href="/vendors">
                      <Button variant="secondary" size="sm" className="gap-2 text-xs">
                        <Plus className="w-4 h-4" /> Add First Vendor
                      </Button>
                    </Link>
                  </div>
                ) : (
                  vendors.map((v) => (
                    <div key={v.id} className="flex items-center justify-between p-4 rounded-xl border border-border/70 bg-card hover:bg-muted/30 transition-colors">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-foreground truncate">{v.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 font-medium">{v.category} • GSTIN: {v.gstin}</p>
                      </div>
                      <div className="flex items-center gap-4 ml-4 shrink-0">
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground uppercase font-extrabold mb-0.5">Balance</p>
                          <p className={`money font-black text-sm ${
                            v.pendingBalance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}>
                            {v.pendingBalance > 0 ? `₹${v.pendingBalance.toLocaleString()}` : 'Settled'}
                          </p>
                        </div>
                        {v.pendingBalance > 0 && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              const amt = prompt(`Pay dues to ${v.name}:`, v.pendingBalance.toString());
                              if (amt && !isNaN(Number(amt))) {
                                settleVendorPayment(v.id, Number(amt), 'UPI');
                              }
                            }}
                            className="text-xs h-8 px-3"
                          >
                            Pay Dues
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Right: Budgets + Quick Actions */}
          <div className="lg:col-span-4 space-y-5">

            {/* Category Budgets */}
            <Card className="p-6 space-y-5 border-border">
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
              <Link href="/reports">
                <Button variant="secondary" size="sm" className="w-full text-xs gap-2 font-bold mt-2">
                  <BarChart3 className="w-4 h-4" /> Full Budget Analytics
                </Button>
              </Link>
            </Card>

            {/* Quick Actions */}
            <Card className="p-6 space-y-4 border-border">
              <h2 className="section-title">Quick Actions</h2>
              <div className="grid grid-cols-1 gap-2.5">
                {[
                  { href: '/add-entry', icon: Plus, label: 'Log Office Expense', color: 'text-primary' },
                  { href: '/expenses', icon: FileText, label: 'View Expense Ledger', color: 'text-purple-600 dark:text-purple-400' },
                  { href: '/vendors', icon: Users, label: 'Manage Vendor Parties', color: 'text-amber-600 dark:text-amber-400' },
                  { href: '/reports', icon: BarChart3, label: 'Financial & Budget Reports', color: 'text-emerald-600 dark:text-emerald-400' },
                ].map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="flex items-center gap-3 p-3.5 rounded-xl border border-border/70 bg-card hover:border-primary/40 hover:bg-primary/5 transition-all duration-200 group shadow-xs"
                  >
                    <action.icon className={`w-4 h-4 ${action.color} group-hover:scale-110 transition-transform`} />
                    <span className="text-xs font-bold text-foreground">{action.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            </Card>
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
