'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useKhata } from '@/context/KhataContext';
import {
  ArrowLeft, CheckCircle2, ShoppingCart, CreditCard,
  ReceiptText, Tag, Building2, AlertTriangle,
  FileText, Hash, User, MessageSquare, BadgeIndianRupee,
  Info,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const CATEGORIES = [
  'Pantry & Beverages',
  'Stationery & Paper',
  'Electronics & IT',
  'Cleaning & Housekeeping',
  'Furniture & Breakroom',
  'Utilities & Maintenance',
];

const PAYMENT_MODES = [
  { value: 'UPI',         label: '⚡ UPI (GPay / PhonePe / Paytm)' },
  { value: 'NET_BANKING', label: '🏦 Net Banking / RTGS / NEFT' },
  { value: 'NET_30',      label: '📅 Net 30 Credit Line' },
  { value: 'CASH',        label: '💵 Petty Cash' },
  { value: 'CREDIT_CARD', label: '💳 Corporate Credit Card' },
];

const ENTRY_TYPES = [
  { value: 'EXPENSE',     label: 'Supply / Expense', sub: 'Office purchase or requisition',   icon: ShoppingCart },
  { value: 'PAYMENT_OUT', label: 'Payment Made',     sub: "Pay off a vendor's pending dues", icon: CreditCard },
] as const;

const textareaCls =
  'flex w-full rounded-xl border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ring-offset-background transition-all duration-200 resize-none';

// ─── Field wrapper: label + control + hint/error ───────────
function Field({
  id, label, required, hint, error, children,
}: {
  id: string; label: string; required?: boolean; hint?: string; error?: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold text-foreground mb-1.5">
        {label} {required && <span className="text-destructive" aria-hidden>*</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="text-[11px] font-semibold text-destructive mt-1.5">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
          <Info className="w-3 h-3 shrink-0" /> {hint}
        </p>
      ) : null}
    </div>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <h2 className="section-title flex items-center gap-2">
      <Icon className="w-4 h-4 text-primary" /> {children}
    </h2>
  );
}

function IconInput({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
      {children}
    </div>
  );
}

type Errors = Partial<Record<'title' | 'amount' | 'vendor' | 'paid', string>>;

export default function AddEntryPage() {
  const router = useRouter();
  const { addTransaction, vendors, isLoading } = useKhata();
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    type:        'EXPENSE' as 'EXPENSE' | 'PAYMENT_OUT',
    title:       '',
    description: '',
    category:    CATEGORIES[0],
    vendorId:    vendors[0]?.id ?? '',
    amount:      '',
    quantity:    '1',
    unitPrice:   '',
    status:      'PAID' as 'PAID' | 'PENDING',
    paymentMode: 'UPI' as typeof PAYMENT_MODES[number]['value'],
    paidAmount:  '',
    date:        today,
    dueDate:     '',
    invoiceNo:   '',
    poNumber:    '',
    approvedBy:  '',
    department:  '',
    notes:       '',
  });

  const set = (key: string, value: string) => {
    setForm(f => ({ ...f, [key]: value }));
    setErrors({});
  };

  // Vendors may load after first render; fall back to the first one.
  const effectiveVendorId = form.vendorId && vendors.some(v => v.id === form.vendorId)
    ? form.vendorId
    : (vendors[0]?.id ?? '');

  // Auto-calc unit price → total
  const computedAmount = (() => {
    if (form.unitPrice && form.quantity) {
      return (parseFloat(form.unitPrice) * parseFloat(form.quantity)).toFixed(2);
    }
    return form.amount;
  })();

  const numAmount  = parseFloat(computedAmount) || 0;
  const numPaid    = parseFloat(form.paidAmount) || 0;
  const gstAmount  = 0;

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.title.trim()) e.title = 'Please enter a description or title.';
    if (numAmount <= 0) e.amount = 'Enter a total amount greater than 0.';
    if (vendors.length === 0) e.vendor = 'Add a vendor before logging an entry.';
    if (form.status === 'PENDING' && numPaid > numAmount) e.paid = 'Paid amount cannot exceed the total amount.';
    return e;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    const selectedVendor = vendors.find(v => v.id === effectiveVendorId);

    addTransaction({
      type:        form.type,
      title:       form.title,
      category:    form.category,
      vendorId:    effectiveVendorId,
      vendorName:  selectedVendor?.name || 'General Vendor',
      amount:      numAmount,
      paidAmount:  form.status === 'PAID' ? numAmount : numPaid,
      status:      form.status,
      paymentMode: form.paymentMode as any,
      date:        form.date,
      invoiceNo:   form.invoiceNo || `INV-${Date.now().toString().slice(-6)}`,
      notes:       [
        form.description,
        form.poNumber && `PO#: ${form.poNumber}`,
        form.approvedBy && `Approved by: ${form.approvedBy}`,
        form.department && `Dept: ${form.department}`,
        form.notes,
      ].filter(Boolean).join(' · '),
      gstAmount,
    });

    toast.success('Entry saved to ledger', { description: `${form.title} — ₹${numAmount.toLocaleString('en-IN')}` });
    setSubmitted(true);
    setTimeout(() => router.push('/expenses'), 1500);
  };

  if (submitted) {
    return (
      <div className="bg-background min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-foreground">Entry Logged!</h2>
          <p className="text-sm text-muted-foreground">Redirecting to Expense Ledger...</p>
        </div>
      </div>
    );
  }

  const noVendors = !isLoading && vendors.length === 0;

  return (
    <div className="bg-background bg-grid min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

        {/* ── Breadcrumb + Title ── */}
        <div className="page-header">
          <div>
            <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-2">
              <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3 h-3" /> Dashboard
              </Link>
              <span>/</span>
              <span className="text-foreground">Log Entry</span>
            </nav>
            <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">Log Office Entry</h1>
            <p className="section-sub mt-1">Record an office expense, vendor payment, or supply requisition</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-5">
            {[0, 1, 2].map(i => (
              <Card key={i} className="p-5 space-y-4">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </Card>
            ))}
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>

          {/* ── SECTION 1: Entry Type ── */}
          <Card className="p-5 space-y-3 border-border">
            <SectionTitle icon={ReceiptText}>Entry Type</SectionTitle>
            <div role="radiogroup" aria-label="Entry type" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ENTRY_TYPES.map(et => {
                const Icon = et.icon;
                const isActive = form.type === et.value;
                const isExpense = et.value === 'EXPENSE';
                return (
                  <button
                    key={et.value}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => set('type', et.value)}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isActive
                        ? isExpense
                          ? 'border-primary bg-primary/10'
                          : 'border-emerald-500 bg-emerald-500/10'
                        : 'border-border hover:border-primary/40 bg-card'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive
                        ? isExpense ? 'bg-primary text-primary-foreground' : 'bg-emerald-600 text-white'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className={`text-sm font-bold ${isActive ? (isExpense ? 'text-primary' : 'text-emerald-600 dark:text-emerald-400') : 'text-foreground'}`}>
                        {et.label}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{et.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* ── SECTION 2: What Was Purchased ── */}
          <Card className="p-5 space-y-4 border-border">
            <SectionTitle icon={Tag}>Item / Entry Details</SectionTitle>

            <Field id="e-title" label="Description / Title" required error={errors.title}>
              <Input
                id="e-title"
                aria-invalid={!!errors.title}
                aria-describedby={errors.title ? 'e-title-err' : undefined}
                placeholder={form.type === 'EXPENSE'
                  ? 'e.g. 50 Box JK A4 Copier Paper (75 GSM) + Stapler Pins'
                  : 'e.g. Payment to Metro Pantry for July supplies'}
                value={form.title}
                onChange={e => set('title', e.target.value)}
              />
            </Field>

            {form.type === 'EXPENSE' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field id="e-qty" label="Quantity">
                  <Input
                    id="e-qty"
                    type="number" min="1"
                    className="font-mono"
                    placeholder="1"
                    value={form.quantity}
                    onChange={e => { set('quantity', e.target.value); set('amount', ''); }}
                  />
                </Field>
                <Field id="e-unit" label="Unit Price (₹)">
                  <Input
                    id="e-unit"
                    type="number" min="0" step="0.01"
                    className="font-mono"
                    placeholder="Price per unit"
                    value={form.unitPrice}
                    onChange={e => { set('unitPrice', e.target.value); set('amount', ''); }}
                  />
                </Field>
              </div>
            )}

            <Field id="e-desc" label="Additional Details">
              <textarea
                id="e-desc"
                rows={2}
                className={textareaCls}
                placeholder="Specifications, purpose, location installed, etc."
                value={form.description}
                onChange={e => set('description', e.target.value)}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-bold text-foreground mb-1.5">
                  Supply Category <span className="text-destructive" aria-hidden>*</span>
                </span>
                <Select
                  ariaLabel="Supply category"
                  value={form.category}
                  onValueChange={v => set('category', v)}
                  options={CATEGORIES.map(c => ({ value: c, label: c }))}
                />
              </div>
              <div>
                <span className="block text-xs font-bold text-foreground mb-1.5">
                  Vendor / Supplier <span className="text-destructive" aria-hidden>*</span>
                </span>
                {noVendors ? (
                  <div className="flex items-center gap-2 px-4 h-10 bg-amber-500/10 border border-amber-500/30 rounded-xl">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                      No vendors yet —{' '}
                      <Link href="/vendors" className="font-bold underline text-primary">Add first</Link>
                    </span>
                  </div>
                ) : (
                  <Select
                    ariaLabel="Vendor"
                    value={effectiveVendorId}
                    onValueChange={v => set('vendorId', v)}
                    options={vendors.map(v => ({ value: v.id, label: v.name }))}
                  />
                )}
              </div>
            </div>
          </Card>

          {/* ── SECTION 3: Financials ── */}
          <Card className="p-5 space-y-4 border-border">
            <SectionTitle icon={BadgeIndianRupee}>Financial Details</SectionTitle>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                id="e-amount"
                label="Total Amount (₹)"
                required
                error={errors.amount}
                hint={form.unitPrice && form.quantity ? 'Calculated from quantity × unit price.' : undefined}
              >
                <Input
                  id="e-amount"
                  type="number" min="1" step="0.01"
                  className="font-mono font-bold text-base"
                  placeholder="₹ 0.00"
                  aria-invalid={!!errors.amount}
                  aria-describedby={errors.amount ? 'e-amount-err' : undefined}
                  value={form.unitPrice && form.quantity ? computedAmount : form.amount}
                  onChange={e => { set('amount', e.target.value); set('unitPrice', ''); }}
                />
              </Field>

              <div>
                <span className="block text-xs font-bold text-foreground mb-1.5">Payment Status</span>
                <div role="radiogroup" aria-label="Payment status" className="flex gap-2">
                  {[
                    { value: 'PAID', label: '✓ Paid', cls: 'bg-emerald-600 text-white border-transparent' },
                    { value: 'PENDING', label: '⏳ Pending', cls: 'bg-amber-500 text-white border-transparent' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={form.status === opt.value}
                      onClick={() => set('status', opt.value)}
                      className={`flex-1 h-10 rounded-xl text-xs font-bold transition-all border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        form.status === opt.value
                          ? opt.cls + ' shadow'
                          : 'bg-background text-muted-foreground border-border hover:border-primary/40'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {form.status === 'PENDING' && numAmount > 0 && (
              <div className="animate-fade-in">
                <Field
                  id="e-paid"
                  label="Amount Already Paid (if partial)"
                  error={errors.paid}
                  hint={numPaid > 0 && numPaid <= numAmount ? `Balance due: ₹${(numAmount - numPaid).toLocaleString('en-IN')}` : 'Leave blank if nothing has been paid.'}
                >
                  <Input
                    id="e-paid"
                    type="number" min="0" max={numAmount} step="0.01"
                    className="font-mono text-sm"
                    placeholder="₹ 0"
                    aria-invalid={!!errors.paid}
                    aria-describedby={errors.paid ? 'e-paid-err' : undefined}
                    value={form.paidAmount}
                    onChange={e => set('paidAmount', e.target.value)}
                  />
                </Field>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-bold text-foreground mb-1.5">Payment Mode</span>
                <Select
                  ariaLabel="Payment mode"
                  value={form.paymentMode}
                  onValueChange={v => set('paymentMode', v)}
                  options={PAYMENT_MODES}
                />
              </div>
              <Field id="e-date" label="Transaction / Invoice Date">
                <Input id="e-date" type="date" value={form.date} onChange={e => set('date', e.target.value)} />
              </Field>
            </div>

            {(form.paymentMode === 'NET_30' || form.status === 'PENDING') && (
              <div className="animate-fade-in">
                <Field id="e-due" label="Payment Due Date" hint="Set when this Net 30 / pending payment is due to the vendor.">
                  <Input
                    id="e-due"
                    type="date"
                    className="border-amber-500/40"
                    value={form.dueDate}
                    onChange={e => set('dueDate', e.target.value)}
                  />
                </Field>
              </div>
            )}
          </Card>

          {/* ── SECTION 4: Reference & Approval ── */}
          <Card className="p-5 space-y-4 border-border">
            <SectionTitle icon={FileText}>Reference & Approval</SectionTitle>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field id="e-inv" label="Invoice / Bill Number" hint="From the supplier's tax invoice / purchase order.">
                <IconInput icon={Hash}>
                  <Input
                    id="e-inv"
                    className="pl-9 font-mono text-sm uppercase"
                    placeholder="INV-2026-0001"
                    value={form.invoiceNo}
                    onChange={e => set('invoiceNo', e.target.value.toUpperCase())}
                  />
                </IconInput>
              </Field>
              <Field id="e-po" label="Internal PO / Requisition Number">
                <IconInput icon={Hash}>
                  <Input
                    id="e-po"
                    className="pl-9 font-mono text-sm uppercase"
                    placeholder="PO-2026-0021"
                    value={form.poNumber}
                    onChange={e => set('poNumber', e.target.value.toUpperCase())}
                  />
                </IconInput>
              </Field>
              <Field id="e-appr" label="Approved By">
                <IconInput icon={User}>
                  <Input
                    id="e-appr"
                    className="pl-9"
                    placeholder="e.g. Priya Sharma (Operations Manager)"
                    value={form.approvedBy}
                    onChange={e => set('approvedBy', e.target.value)}
                  />
                </IconInput>
              </Field>
              <Field id="e-dept" label="Department / Cost Center">
                <IconInput icon={Building2}>
                  <Input
                    id="e-dept"
                    className="pl-9"
                    placeholder="e.g. Engineering, HR, Facilities"
                    value={form.department}
                    onChange={e => set('department', e.target.value)}
                  />
                </IconInput>
              </Field>
            </div>

            <Field id="e-notes" label="Notes / Remarks">
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                <textarea
                  id="e-notes"
                  rows={2}
                  className={`${textareaCls} pl-9`}
                  placeholder="Any additional notes, delivery info, or justification..."
                  value={form.notes}
                  onChange={e => set('notes', e.target.value)}
                />
              </div>
            </Field>
          </Card>

          {/* ── Live Preview ── */}
          {form.title && numAmount > 0 && (
            <Card className="border-primary/30 p-5 bg-primary/5 space-y-3 animate-fade-in">
              <h2 className="text-xs font-extrabold text-primary uppercase tracking-wider">Entry Preview</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Type',         value: form.type.replace('_', ' ') },
                  { label: 'Category',     value: form.category },
                  { label: 'Vendor',       value: vendors.find(v => v.id === effectiveVendorId)?.name || '—' },
                  { label: 'Total Amount', value: `₹${numAmount.toLocaleString('en-IN')}`, mono: true, highlight: true },
                  { label: 'Status',       value: form.status, success: form.status === 'PAID' },
                  { label: 'Mode',         value: form.paymentMode.replace('_', ' ') },
                  { label: 'Date',         value: form.date },
                ].map(item => (
                  <div key={item.label} className="bg-card rounded-lg px-3 py-2 border border-border">
                    <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">{item.label}</p>
                    <p className={`text-sm font-bold mt-0.5 break-words ${item.mono ? 'money' : ''} ${
                      item.highlight ? 'text-foreground' :
                      item.success ? 'text-emerald-600 dark:text-emerald-400' :
                      'text-foreground/80'
                    }`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* ── Submit ── */}
          {errors.vendor && (
            <p role="alert" className="text-xs font-semibold text-destructive text-center">{errors.vendor}</p>
          )}
          <Button type="submit" size="lg" className="w-full gap-2 text-sm font-bold shadow-brand" disabled={noVendors}>
            <CheckCircle2 className="w-5 h-5" />
            Save Entry to Expenses
          </Button>

          {noVendors && (
            <p className="text-center text-xs text-amber-600 dark:text-amber-400 font-semibold">
              ⚠ Please{' '}
              <Link href="/vendors" className="underline">add a vendor</Link>
              {' '}before logging an entry.
            </p>
          )}
        </form>
        )}
      </div>
    </div>
  );
}
