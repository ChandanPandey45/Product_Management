'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useKhata } from '@/context/KhataContext';
import {
  Plus, ArrowLeft, Phone, Mail, Building2,
  FileText, CheckCircle2, AlertCircle, Banknote, Trash2, ReceiptText, Search, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

const VENDOR_CATEGORIES = [
  'Pantry & Beverages', 'Stationery & Paper',
  'Electronics & IT', 'Cleaning & Housekeeping',
  'Furniture & Breakroom', 'Utilities & Maintenance',
];

const EMPTY_FORM = { name: '', contactPerson: '', phone: '', email: '', gstin: '', category: 'Pantry & Beverages' };

type FormErrors = Partial<Record<'name' | 'contactPerson' | 'email', string>>;

function FieldLabel({ htmlFor, children, required }: { htmlFor: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-bold text-foreground mb-1.5">
      {children} {required && <span className="text-destructive" aria-hidden>*</span>}
    </label>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return <p id={id} role="alert" className="text-[11px] font-semibold text-destructive mt-1">{message}</p>;
}

export default function VendorsPage() {
  const router = useRouter();
  const { vendors, addVendor, deleteVendor, settleVendorPayment, getVendorTransactions, isLoading } = useKhata();
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [search, setSearch] = useState('');
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);
  const [payTarget, setPayTarget] = useState<{ id: string; name: string; pending: number } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payError, setPayError] = useState('');

  // Single memoised computation of per-vendor metrics.
  const vendorMetrics = useMemo(() => vendors.map(v => {
    const vTxns = getVendorTransactions(v.id);
    let billed = 0;
    let paid = 0;

    vTxns.forEach(t => {
      if (t.type === 'EXPENSE') {
        billed += t.amount;
        paid += (t.status === 'PAID' ? t.amount : (t.paidAmount || 0));
      } else if (t.type === 'PAYMENT_OUT') {
        paid += t.amount;
      }
    });

    if (vTxns.length === 0) {
      billed = v.totalBilled || 0;
      paid = v.totalPaid || 0;
    }

    const pending = Math.max(0, billed - paid);
    return { ...v, billed, paid, pending, isSettled: pending <= 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [vendors, getVendorTransactions]);

  const totalDues = vendorMetrics.reduce((s, vm) => s + vm.pending, 0);
  const settledCount = vendorMetrics.filter(vm => vm.isSettled).length;

  const visibleVendors = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return vendorMetrics;
    return vendorMetrics.filter(v =>
      v.name.toLowerCase().includes(q) ||
      (v.contactPerson || '').toLowerCase().includes(q) ||
      (v.category || '').toLowerCase().includes(q)
    );
  }, [vendorMetrics, search]);

  const selectedVendor = vendors.find(v => v.id === selectedVendorId);
  const selectedVendorTxns = selectedVendorId ? getVendorTransactions(selectedVendorId) : [];

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!formData.name.trim()) e.name = 'Company name is required.';
    if (!formData.contactPerson.trim()) e.contactPerson = 'Contact person is required.';
    if (formData.email.trim() && !/^\S+@\S+\.\S+$/.test(formData.email.trim())) e.email = 'Enter a valid email address.';
    return e;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    addVendor(formData);
    toast.success(`Vendor "${formData.name.trim()}" added`);
    setIsAddOpen(false);
    setFormData(EMPTY_FORM);
  };

  const openAdd = () => { setErrors({}); setFormData(EMPTY_FORM); setIsAddOpen(true); };

  const openPay = (v: { id: string; name: string; pending: number }) => {
    setPayTarget(v);
    setPayAmount(v.pending.toString());
    setPayError('');
  };

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Number(payAmount);
    if (!payAmount.trim() || isNaN(amt) || amt <= 0) {
      setPayError('Enter a payment amount greater than 0.');
      return;
    }
    settleVendorPayment(payTarget.id, amt, 'UPI');
    toast.success(`Payment of ₹${amt.toLocaleString('en-IN')} recorded for ${payTarget.name}`);
    setPayTarget(null);
  };

  const generateBill = (v: { id: string; name: string }) => {
    const vTxns = getVendorTransactions(v.id);
    if (v.name.toLowerCase().includes('rajnath') || v.name.toLowerCase().includes('fruit')) {
      let rawItems: Array<{ name: string; qty: number; unit?: string; rate: number; total?: number }> = [];

      // 1. Check local fruit logs
      const storedLogs = localStorage.getItem('tranzita_fruit_logs_v5');
      if (storedLogs) {
        try {
          const parsed = JSON.parse(storedLogs);
          parsed.forEach((l: any) => {
            if (l.paymentStatus === 'PENDING') {
              (l.items || []).forEach((it: any) => {
                rawItems.push({
                  name: it.name,
                  qty: Number(it.qty) || 1,
                  unit: it.unit || 'Kg',
                  rate: Number(it.rate) || 0,
                  total: Number(it.total) || 0,
                });
              });
            }
          });
        } catch (e) { }
      }

      // 2. Only if local logs were empty, fallback to parsing transaction titles
      if (rawItems.length === 0) {
        const pendingTxns = vTxns.filter((t: any) => t.type === 'EXPENSE' && (t.status === 'PENDING' || t.status === 'UNPAID'));
        if (pendingTxns.length > 0) {
          pendingTxns.forEach((t: any) => {
            if (t.title && t.title.includes(':')) {
              const parts = t.title.split(':');
              const itemStrings = parts[1].split(',');
              itemStrings.forEach((str: string) => {
                const match = str.trim().match(/^([\d\.]+)\s*([A-Za-z]+)\s+(.+)$/);
                if (match) {
                  const qty = parseFloat(match[1]) || 1;
                  const unit = match[2];
                  const name = match[3].trim();
                  let rate = 70;
                  const lower = name.toLowerCase();
                  if (lower.includes('banana')) rate = 70;
                  else if (lower.includes('pear')) rate = 100;
                  else if (lower.includes('papaya')) rate = 60;
                  else if (lower.includes('apple')) rate = 120;
                  else if (lower.includes('grapes')) rate = 100;
                  else if (lower.includes('mango')) rate = 80;
                  else if (lower.includes('watermelon') || lower.includes('melon')) rate = 30;

                  rawItems.push({ name, qty, unit, rate, total: qty * rate });
                }
              });
            }
          });
        }
      }

      // Deduplicate / Group items by name + rate + unit
      const itemGroupMap = new Map<string, { itemName: string; quantity: number; unit: string; rate: number; total: number }>();
      rawItems.forEach(it => {
        const name = (it.name || '').trim();
        const rate = Number(it.rate) || 0;
        const unit = (it.unit || 'Kg').trim();
        const key = `${name.toLowerCase()}_${rate}_${unit.toLowerCase()}`;

        if (itemGroupMap.has(key)) {
          const existing = itemGroupMap.get(key)!;
          existing.quantity += Number(it.qty) || 0;
          existing.total += Number(it.total || (it.qty * rate)) || 0;
        } else {
          itemGroupMap.set(key, {
            itemName: name,
            quantity: Number(it.qty) || 0,
            unit: unit,
            rate: rate,
            total: Number(it.total || (it.qty * rate)) || 0,
          });
        }
      });

      let sNo = 1;
      const fruitItems = Array.from(itemGroupMap.values()).map(it => ({
        id: `item-${Date.now()}-${Math.random()}`,
        sNo: `${sNo++}.`,
        itemName: it.itemName,
        quantity: it.quantity,
        unit: it.unit,
        rate: it.rate,
        total: Math.round(it.total * 100) / 100,
      }));

      const d = new Date();
      const todayStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

      localStorage.setItem('tranzita_pending_slip_items', JSON.stringify({
        vendorName: v.name,
        invoiceType: 'INVOICE',
        invoiceDate: todayStr,
        topDateNotes: '',
        items: fruitItems.length > 0 ? fruitItems : [
          { id: '1', sNo: '1.', itemName: 'Banana', quantity: 10, unit: 'Dozen', rate: 70, total: 700 },
          { id: '2', sNo: '2.', itemName: 'Pear', quantity: 10, unit: 'Kg', rate: 100, total: 1000 },
          { id: '3', sNo: '3.', itemName: 'Papaya', quantity: 35, unit: 'Kg', rate: 60, total: 2100 },
          { id: '4', sNo: '4.', itemName: 'Grapes', quantity: 26.5, unit: 'Kg', rate: 100, total: 2650 },
        ],
      }));
      router.push('/slip');
    } else {
      router.push('/slip');
    }
  };

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* ── Page Header ── */}
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Vendor Ledgers</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Supplier & Vendor Parties</h1>
            <p className="section-sub mt-1">Manage party accounts, outstanding dues, and payment settlements</p>
          </div>
          <Button onClick={openAdd} className="text-xs gap-2 shadow-brand font-bold">
            <Plus className="w-4 h-4" /> Add Vendor
          </Button>
        </div>

        {/* ── Summary Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <Card className="p-5 flex items-center gap-4 border-border">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Total Vendors</p>
              {isLoading ? <Skeleton className="h-8 w-16 mt-1" /> : (
                <p className="text-2xl font-black text-foreground money">{vendors.length}</p>
              )}
            </div>
          </Card>

          <Card className="p-5 flex items-center gap-4 border-rose-500/30">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Total Dues</p>
              {isLoading ? <Skeleton className="h-8 w-28 mt-1" /> : (
                <p className="text-2xl font-black text-rose-600 dark:text-rose-400 money">₹{totalDues.toLocaleString('en-IN')}</p>
              )}
            </div>
          </Card>

          <Card className="p-5 flex items-center gap-4 border-emerald-500/30">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Settled Vendors</p>
              {isLoading ? <Skeleton className="h-8 w-20 mt-1" /> : (
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 money">{settledCount} / {vendors.length}</p>
              )}
            </div>
          </Card>
        </div>

        {/* ── Search ── */}
        {!isLoading && vendors.length > 0 && (
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              aria-label="Search vendors"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, contact or category..."
              className="pl-10"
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
        )}

        {/* ── Vendor Grid ── */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[0, 1, 2].map(i => (
              <Card key={i} className="p-5 space-y-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-8 w-full" />
              </Card>
            ))}
          </div>
        ) : vendors.length === 0 ? (
          <Card className="p-12 text-center space-y-3 border-border">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto">
              <Building2 className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-sm font-bold text-foreground">No vendors yet</p>
            <p className="text-xs text-muted-foreground">Add your first supplier to start tracking bills, dues and payments.</p>
            <Button onClick={openAdd} size="sm" className="text-xs gap-2 font-bold">
              <Plus className="w-4 h-4" /> Add First Vendor
            </Button>
          </Card>
        ) : visibleVendors.length === 0 ? (
          <Card className="p-10 text-center space-y-2 border-border">
            <Search className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="text-sm font-bold text-foreground">No vendors match &quot;{search}&quot;</p>
            <button onClick={() => setSearch('')} className="text-xs text-primary font-bold hover:underline">Clear search</button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {visibleVendors.map((v) => {
              const totalBilled = v.billed;
              const totalPaid = v.paid;
              const pendingBalance = v.pending;
              const isSettled = v.isSettled;

              return (
                <Card key={v.id} className="p-5 space-y-4 hover:shadow-md transition-all duration-200 flex flex-col border-border">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Badge variant="secondary" className="mb-1.5">{v.category}</Badge>
                      <h3 className="font-bold text-foreground leading-tight truncate text-base">{v.name}</h3>
                      <p className="text-xs text-muted-foreground mt-0.5 font-medium">{v.contactPerson}</p>
                    </div>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isSettled ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'}`}>
                      {isSettled ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                    </div>
                  </div>

                  {/* Contact */}
                  <div className="space-y-1.5 text-xs text-muted-foreground py-3 border-y border-border/70">
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 shrink-0" /> <span>{v.phone || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{v.email || '—'}</span>
                    </div>
                    <div className="font-mono text-[10px]">GSTIN: {v.gstin || 'N/A'}</div>
                  </div>

                  {/* Balance summary */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: 'Billed', value: totalBilled, color: 'text-foreground' },
                      { label: 'Paid', value: totalPaid, color: 'text-emerald-600 dark:text-emerald-400' },
                      { label: 'Balance', value: pendingBalance, color: pendingBalance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400' },
                    ].map((item) => (
                      <div key={item.label} className="bg-muted/60 rounded-xl p-2 border border-border/40">
                        <p className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-wider">{item.label}</p>
                        <p className={`money text-xs font-black ${item.color} mt-0.5`}>
                          {item.value < 0 ? '-' : ''}₹{Math.abs(item.value).toLocaleString('en-IN')}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 mt-auto pt-1">
                    <Button variant="outline" size="sm" onClick={() => setSelectedVendorId(v.id)} className="text-xs flex-1 gap-1.5">
                      <FileText className="w-3.5 h-3.5" /> Statement
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => generateBill(v)}
                      className="text-xs flex-1 gap-1.5 bg-primary/10 hover:bg-primary/20 text-primary font-semibold"
                    >
                      <ReceiptText className="w-3.5 h-3.5" /> Generate Bill
                    </Button>
                    {!isSettled && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => openPay({ id: v.id, name: v.name, pending: pendingBalance })}
                        className="text-xs flex-1 gap-1.5"
                      >
                        <Banknote className="w-3.5 h-3.5" /> Pay Dues
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setToDelete({ id: v.id, name: v.name })}
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      aria-label={`Delete vendor ${v.name}`}
                      title="Delete Vendor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* ── Delete confirm ── */}
        <ConfirmDialog
          open={!!toDelete}
          title="Delete this vendor?"
          description={<>&quot;{toDelete?.name}&quot; will be permanently removed from your vendor list.</>}
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            if (toDelete) {
              deleteVendor(toDelete.id);
              toast.success(`Vendor "${toDelete.name}" deleted`);
            }
            setToDelete(null);
          }}
        />

        {/* ── Pay Dues Modal ── */}
        <Dialog open={!!payTarget} onOpenChange={(o) => { if (!o) setPayTarget(null); }}>
          <DialogHeader>
            <DialogTitle>Pay Dues</DialogTitle>
            <DialogDescription>
              Record a payment to {payTarget?.name}. Outstanding: ₹{payTarget?.pending.toLocaleString('en-IN')}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitPayment} className="space-y-4 mt-2" noValidate>
            <div>
              <FieldLabel htmlFor="pay-amount" required>Payment Amount (₹)</FieldLabel>
              <Input
                id="pay-amount"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                autoFocus
                className="font-mono"
                value={payAmount}
                aria-invalid={!!payError}
                aria-describedby={payError ? 'pay-amount-err' : undefined}
                onChange={e => { setPayAmount(e.target.value); setPayError(''); }}
              />
              <FieldError id="pay-amount-err" message={payError} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setPayTarget(null)}>Cancel</Button>
              <Button type="submit" size="sm" className="gap-1.5 font-bold">
                <Banknote className="w-3.5 h-3.5" /> Record Payment
              </Button>
            </DialogFooter>
          </form>
        </Dialog>

        {/* ── Vendor Statement Modal ── */}
        <Dialog open={!!selectedVendor} onOpenChange={() => setSelectedVendorId(null)}>
          {selectedVendor && (() => {
            const m = vendorMetrics.find(vm => vm.id === selectedVendor.id);
            const due = m ? m.pending : selectedVendor.pendingBalance;
            return (
              <div className="space-y-4">
                <DialogHeader>
                  <DialogTitle>{selectedVendor.name}</DialogTitle>
                  <DialogDescription>
                    Party Statement • Balance:{' '}
                    <span className={due > 0 ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-emerald-600 dark:text-emerald-400 font-bold'}>
                      {due > 0 ? `₹${due.toLocaleString('en-IN')} due` : 'Settled'}
                    </span>
                  </DialogDescription>
                </DialogHeader>
                <div className="max-h-[50vh] overflow-y-auto space-y-2 pr-1">
                  {selectedVendorTxns.length === 0 ? (
                    <div className="text-center py-8 space-y-2">
                      <FileText className="w-8 h-8 text-muted-foreground mx-auto" />
                      <p className="text-sm text-muted-foreground">No transactions for this vendor yet.</p>
                    </div>
                  ) : (
                    selectedVendorTxns.map(t => (
                      <div key={t.id} className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-muted/40">
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-foreground truncate">{t.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{t.date} • {t.id}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="money font-black text-sm text-foreground">₹{t.amount.toLocaleString('en-IN')}</p>
                          <Badge variant={t.status === 'PAID' ? 'success' : 'warning'} className="mt-1">
                            {t.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })()}
        </Dialog>

        {/* ── Add Vendor Modal ── */}
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogHeader>
            <DialogTitle>Add New Vendor Party</DialogTitle>
            <DialogDescription>Register a new office supplier to track credit and ledgers</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2" noValidate>
            <div>
              <FieldLabel htmlFor="v-name" required>Company Name</FieldLabel>
              <Input
                id="v-name"
                placeholder="Metro Pantry & Beverages"
                value={formData.name}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'v-name-err' : undefined}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
              <FieldError id="v-name-err" message={errors.name} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="v-contact" required>Contact Person</FieldLabel>
                <Input
                  id="v-contact"
                  placeholder="Rahul Sharma"
                  value={formData.contactPerson}
                  aria-invalid={!!errors.contactPerson}
                  aria-describedby={errors.contactPerson ? 'v-contact-err' : undefined}
                  onChange={e => setFormData({ ...formData, contactPerson: e.target.value })}
                />
                <FieldError id="v-contact-err" message={errors.contactPerson} />
              </div>
              <div>
                <FieldLabel htmlFor="v-phone">Phone</FieldLabel>
                <Input
                  id="v-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="v-email">Email</FieldLabel>
              <Input
                id="v-email"
                type="email"
                placeholder="billing@vendor.com"
                value={formData.email}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'v-email-err' : undefined}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
              />
              <FieldError id="v-email-err" message={errors.email} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="v-gstin">GSTIN (Optional)</FieldLabel>
                <Input
                  id="v-gstin"
                  className="uppercase font-mono text-xs"
                  placeholder="07AAAAA0000A1Z5"
                  value={formData.gstin}
                  onChange={e => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                />
              </div>
              <div>
                <span className="block text-xs font-bold text-foreground mb-1.5">Category</span>
                <Select
                  ariaLabel="Vendor category"
                  value={formData.category}
                  onValueChange={c => setFormData({ ...formData, category: c })}
                  options={VENDOR_CATEGORIES.map(c => ({ value: c, label: c }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="submit" className="w-full font-bold shadow-brand">
                Save Vendor Party
              </Button>
            </DialogFooter>
          </form>
        </Dialog>
      </div>
    </div>
  );
}
