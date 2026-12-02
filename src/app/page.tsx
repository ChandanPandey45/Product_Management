'use client';

import React from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import { Apple, Package, Plus, ShoppingBag } from 'lucide-react';
import { BlinkitIntegrationModal } from '@/components/blinkit/BlinkitIntegrationModal';
import { AmazonSyncModal } from '@/components/amazon/AmazonSyncModal';
import {
  BalanceStats, BudgetList, PeriodFilter, RecentTransactions, SourceBreakdown, SpendOverview, VendorDues,
} from '@/components/dashboard/DashboardSections';
import { periodSummary, type PeriodKey } from '@/lib/dashboardStats';
import { pendingBills, type FruitBill } from '@/lib/pendingBills';
import { useLocalSync } from '@/lib/useLocalSync';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

// Same grid as the loaded page, so nothing jumps when the data arrives.
function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-[400px] rounded-2xl lg:col-span-2" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {[0, 1, 2].map(i => <Skeleton key={i} className="h-full min-h-[112px] rounded-2xl" />)}
        </div>
      </div>
      <Skeleton className="h-[230px] rounded-2xl" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-[460px] rounded-2xl lg:col-span-2" />
        <Skeleton className="h-[460px] rounded-2xl" />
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
    isLoading,
    totalYouWillGive,
    totalYouWillGet,
    settleVendorPayment,
  } = useKhata();

  const [isBlinkitOpen, setIsBlinkitOpen] = React.useState(false);
  const [isAmazonOpen, setIsAmazonOpen] = React.useState(false);
  const canSync = useLocalSync();
  const [period, setPeriod] = React.useState<PeriodKey>('month');
  const summary = periodSummary(transactions, period);
  const [fruitBills, setFruitBills] = React.useState<FruitBill[] | null>(null);
  const [fruitBillsLoading, setFruitBillsLoading] = React.useState(true);
  React.useEffect(() => {
    const controller = new AbortController();
    async function loadFruitBills() {
      try {
        const response = await fetch('/api/fruits', { signal: controller.signal, cache: 'no-store' });
        const result = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || 'Failed to load fruit register');
        }
        setFruitBills(result.data);
      } catch (error) {
        if (!controller.signal.aborted) console.error('Failed to load pending fruit bills:', error);
      } finally {
        if (!controller.signal.aborted) setFruitBillsLoading(false);
      }
    }
    loadFruitBills();
    return () => controller.abort();
  }, []);
  const [payVendor, setPayVendor] = React.useState<{ id: string; name: string; due: number } | null>(null);
  const [payAmount, setPayAmount] = React.useState('');
  const [payMode, setPayMode] = React.useState<'UPI' | 'CASH' | 'NET_BANKING'>('UPI');
  const payValue = Number(payAmount);
  const payValid = !!payVendor && payValue > 0 && payValue <= payVendor.due;
  const submitPay = async () => {
    if (!payVendor || !payValid) return;
    await settleVendorPayment(payVendor.id, payValue, payMode);
    setPayVendor(null);
  };

  return (
    <div className="bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* ── Header + actions ── */}
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Office spend overview</h1>
            <p className="section-sub mt-1">Expenses, vendor dues and budgets for Tranzita Systems</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canSync && (
              <>
                <Button variant="outline" size="sm" className="h-10 gap-2" onClick={() => setIsBlinkitOpen(true)}>
                  <ShoppingBag className="h-4 w-4 text-amber-500" /> Sync Blinkit
                </Button>
                <Button variant="outline" size="sm" className="h-10 gap-2" onClick={() => setIsAmazonOpen(true)}>
                  <Package className="h-4 w-4 text-orange-500" /> Sync Amazon
                </Button>
              </>
            )}
            <Button asChild variant="outline" size="sm" className="h-10 gap-2">
              <Link href="/fruits"><Apple className="h-4 w-4 text-emerald-500" /> Fruits register</Link>
            </Button>
            <Button asChild size="sm" className="h-10 gap-2">
              <Link href="/add-entry"><Plus className="h-4 w-4" /> Log entry</Link>
            </Button>
          </div>
        </header>

        <PeriodFilter value={period} onChange={setPeriod} />

        {isLoading ? <DashboardSkeleton /> : (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="min-w-0 lg:col-span-2 [&>*]:h-full">
                <SpendOverview summary={summary} />
              </div>
              <BalanceStats
                outstanding={fruitBills ? pendingBills(transactions, fruitBills) : null}
                outstandingLoading={fruitBillsLoading}
                vendors={vendors}
                youWillGive={totalYouWillGive}
                youWillGet={totalYouWillGet}
              />
            </div>

            <SourceBreakdown summary={summary} />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
              <div className="min-w-0 space-y-6 lg:col-span-2">
                <RecentTransactions transactions={summary.transactions} period={summary.title} />
                <VendorDues
                  vendors={vendors}
                  onPay={v => {
                    setPayVendor({ id: v.id, name: v.name, due: v.pendingBalance });
                    setPayAmount(String(v.pendingBalance));
                    setPayMode('UPI');
                  }}
                />
              </div>
              <BudgetList budgets={categoriesBudget} summary={summary} />
            </div>
          </>
        )}
      </div>

      <AmazonSyncModal isOpen={isAmazonOpen} onClose={() => setIsAmazonOpen(false)} />

      <BlinkitIntegrationModal
        isOpen={isBlinkitOpen}
        onClose={() => setIsBlinkitOpen(false)}
      />

      {/* Pay Dues dialog */}
      <Dialog open={!!payVendor} onOpenChange={(o) => { if (!o) setPayVendor(null); }}>
        <DialogHeader>
          <DialogTitle>Pay dues to {payVendor?.name}</DialogTitle>
          <DialogDescription>
            Outstanding balance: ₹{payVendor?.due.toLocaleString('en-IN')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Amount (₹)</label>
            <Input
              type="number"
              min={1}
              max={payVendor?.due}
              value={payAmount}
              onChange={e => setPayAmount(e.target.value)}
              autoFocus
            />
            {payAmount !== '' && !payValid && (
              <p className="text-[11px] text-destructive font-semibold">
                Enter an amount between ₹1 and ₹{payVendor?.due.toLocaleString('en-IN')}.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground">Payment mode</label>
            <div className="flex gap-2">
              {(['UPI', 'CASH', 'NET_BANKING'] as const).map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPayMode(m)}
                  className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${payMode === m ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-input text-muted-foreground hover:text-foreground'}`}
                >
                  {m.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setPayVendor(null)}>Cancel</Button>
          <Button size="sm" disabled={!payValid} onClick={submitPay}>Record Payment</Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
}
