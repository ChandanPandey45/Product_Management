'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  ArrowLeft, CheckCircle2, ShoppingCart, CreditCard,
  ReceiptText, Calendar, Tag, Building2, AlertTriangle,
  FileText, Hash, User, MessageSquare, BadgeIndianRupee,
  Info
} from 'lucide-react';

const CATEGORIES = [
  'Pantry & Beverages',
  'Stationery & Paper',
  'Electronics & IT',
  'Cleaning & Housekeeping',
  'Furniture & Breakroom',
  'Utilities & Maintenance',
];

const PAYMENT_MODES = [
  { value: 'UPI',         label: 'UPI (GPay / PhonePe / Paytm)', emoji: '⚡' },
  { value: 'NET_BANKING', label: 'Net Banking / RTGS / NEFT',    emoji: '🏦' },
  { value: 'NET_30',      label: 'Net 30 Credit Line',           emoji: '📅' },
  { value: 'CASH',        label: 'Petty Cash',                   emoji: '💵' },
  { value: 'CREDIT_CARD', label: 'Corporate Credit Card',        emoji: '💳' },
];

const ENTRY_TYPES = [
  {
    value: 'EXPENSE',
    label: 'Supply / Expense',
    sub: 'Office purchase or requisition',
    icon: ShoppingCart,
    color: 'brand',
  },
  {
    value: 'PAYMENT_OUT',
    label: 'Payment Made',
    sub: "Pay off a vendor's pending dues",
    icon: CreditCard,
    color: 'emerald',
  },
];

// ─── Field label helper ────────────────────────────────────
function Label({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
      {children} {required && <span className="text-rose-500">*</span>}
    </label>
  );
}

// ─── Info tip ─────────────────────────────────────────────
function Tip({ text }: { text: string }) {
  return (
    <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
      <Info className="w-3 h-3 shrink-0" /> {text}
    </p>
  );
}

export default function AddEntryPage() {
  const router = useRouter();
  const { addTransaction, vendors } = useKhata();
  const [submitted, setSubmitted] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    // Core
    type:        'EXPENSE' as 'EXPENSE' | 'PAYMENT_OUT',
    title:       '',
    description: '',

    // Classification
    category:    CATEGORIES[0],
    vendorId:    vendors[0]?.id ?? '',

    // Financials
    amount:      '',
    quantity:    '1',
    unitPrice:   '',

    // Payment
    status:      'PAID' as 'PAID' | 'PENDING',
    paymentMode: 'UPI' as typeof PAYMENT_MODES[number]['value'],
    paidAmount:  '',

    // Date
    date:        today,
    dueDate:     '',

    // Reference
    invoiceNo:   '',
    poNumber:    '',

    // People
    approvedBy:  '',
    department:  '',
    notes:       '',
  });

  const set = (key: string, value: string) => setForm(f => ({ ...f, [key]: value }));

  // Auto-calc unit price → total
  const computedAmount = (() => {
    if (form.unitPrice && form.quantity) {
      return (parseFloat(form.unitPrice) * parseFloat(form.quantity)).toFixed(2);
    }
    return form.amount;
  })();

  const numAmount  = parseFloat(computedAmount) || 0;
  const numPaid    = parseFloat(form.paidAmount) || 0;
  // GST commented out for now:
  // const gstAmount  = Math.round((numAmount * 18) / 118);
  // const baseAmount = numAmount - gstAmount;
  const gstAmount  = 0;
  const baseAmount = numAmount;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title || !computedAmount) return;

    const selectedVendor = vendors.find(v => v.id === form.vendorId);

    addTransaction({
      type:        form.type,
      title:       form.title,
      category:    form.category,
      vendorId:    form.vendorId,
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

    setSubmitted(true);
    setTimeout(() => router.push('/expenses'), 1500);
  };

  if (submitted) {
    return (
      <div className="bg-surface-light dark:bg-surface-dark min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Entry Logged!</h2>
          <p className="text-sm text-slate-500">Redirecting to Expense Ledger...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface-light dark:bg-surface-dark bg-grid min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">

        {/* ── Breadcrumb + Title ── */}
        <div>
          <nav className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-2">
            <Link href="/" className="hover:text-brand transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Dashboard
            </Link>
            <span>/</span>
            <span className="text-slate-700 dark:text-slate-300">Log Entry</span>
          </nav>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Log Office Entry</h1>
          <p className="section-sub mt-1">Record an office expense, vendor payment, or supply requisition</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* ── SECTION 1: Entry Type ── */}
          <div className="card p-5 space-y-3">
            <h2 className="section-title flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-brand" /> Entry Type
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {ENTRY_TYPES.map(et => {
                const Icon = et.icon;
                const isActive = form.type === et.value;
                return (
                  <button
                    key={et.value}
                    type="button"
                    onClick={() => set('type', et.value)}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left transition-all ${
                      isActive
                        ? et.value === 'EXPENSE'
                          ? 'border-brand bg-brand/5 dark:bg-brand/10'
                          : 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive
                        ? et.value === 'EXPENSE' ? 'bg-brand text-white' : 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}>
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <p className={`text-sm font-bold ${isActive ? (et.value === 'EXPENSE' ? 'text-brand' : 'text-emerald-700 dark:text-emerald-400') : 'text-slate-700 dark:text-slate-300'}`}>
                        {et.label}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{et.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── SECTION 2: What Was Purchased ── */}
          <div className="card p-5 space-y-4">
            <h2 className="section-title flex items-center gap-2">
              <Tag className="w-4 h-4 text-brand" /> Item / Entry Details
            </h2>

            {/* Title */}
            <div>
              <Label required>Description / Title</Label>
              <input
                required
                className="input"
                placeholder={form.type === 'EXPENSE'
                  ? 'e.g. 50 Box JK A4 Copier Paper (75 GSM) + Stapler Pins'
                  : 'e.g. Payment to Metro Pantry for July supplies'}
                value={form.title}
                onChange={e => set('title', e.target.value)}
              />
            </div>

            {/* Quantity + Unit Price */}
            {form.type === 'EXPENSE' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Quantity</Label>
                  <input
                    type="number" min="1"
                    className="input font-mono"
                    placeholder="1"
                    value={form.quantity}
                    onChange={e => {
                      set('quantity', e.target.value);
                      set('amount', '');
                    }}
                  />
                </div>
                <div>
                  <Label>Unit Price (₹)</Label>
                  <input
                    type="number" min="0" step="0.01"
                    className="input font-mono"
                    placeholder="Price per unit"
                    value={form.unitPrice}
                    onChange={e => {
                      set('unitPrice', e.target.value);
                      set('amount', '');
                    }}
                  />
                </div>
              </div>
            )}

            {/* Description */}
            <div>
              <Label>Additional Details</Label>
              <textarea
                rows={2}
                className="input resize-none"
                placeholder="Specifications, purpose, location installed, etc."
                value={form.description}
                onChange={e => set('description', e.target.value)}
              />
            </div>

            {/* Category + Vendor */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required>Supply Category</Label>
                <select className="select" value={form.category} onChange={e => set('category', e.target.value)}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <Label required>Vendor / Supplier</Label>
                {vendors.length === 0 ? (
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-xs text-amber-700 dark:text-amber-300 font-semibold">
                      No vendors yet —{' '}
                      <Link href="/vendors" className="font-bold underline text-brand">Add first</Link>
                    </span>
                  </div>
                ) : (
                  <select className="select" value={form.vendorId} onChange={e => set('vendorId', e.target.value)}>
                    {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                )}
              </div>
            </div>
          </div>

          {/* ── SECTION 3: Financials ── */}
          <div className="card p-5 space-y-4">
            <h2 className="section-title flex items-center gap-2">
              <BadgeIndianRupee className="w-4 h-4 text-brand" /> Financial Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Total Amount */}
              <div>
                <Label required>
                  Total Amount (₹)
                </Label>
                <input
                  required
                  type="number" min="1" step="0.01"
                  className="input font-mono font-bold text-base"
                  placeholder="₹ 0.00"
                  value={form.unitPrice && form.quantity ? computedAmount : form.amount}
                  onChange={e => { set('amount', e.target.value); set('unitPrice', ''); }}
                />
                {/* GST breakdown — commented out for now
                {numAmount > 0 && (
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
                    <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-2">
                      <p className="text-slate-400 font-semibold">Base (ex-GST)</p>
                      <p className="money font-bold text-slate-700 dark:text-slate-200">₹{baseAmount.toLocaleString()}</p>
                    </div>
                    <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2">
                      <p className="text-amber-600 dark:text-amber-400 font-semibold">GST @ 18%</p>
                      <p className="money font-bold text-amber-700 dark:text-amber-300">+₹{gstAmount.toLocaleString()}</p>
                    </div>
                  </div>
                )}
                */}
              </div>

              {/* Payment Status */}
              <div>
                <Label>Payment Status</Label>
                <div className="flex gap-2">
                  {[
                    { value: 'PAID', label: '✓ Paid',     cls: 'bg-emerald-600 text-white border-transparent' },
                    { value: 'PENDING', label: '⏳ Pending', cls: 'bg-amber-500 text-white border-transparent' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => set('status', opt.value)}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all border-2 ${
                        form.status === opt.value
                          ? opt.cls + ' shadow'
                          : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Partial payment */}
                {form.status === 'PENDING' && numAmount > 0 && (
                  <div className="mt-3 animate-fade-in">
                    <Label>Amount Already Paid (if partial)</Label>
                    <input
                      type="number" min="0" max={numAmount} step="0.01"
                      className="input font-mono text-sm"
                      placeholder="₹ 0 (leave blank if nothing paid)"
                      value={form.paidAmount}
                      onChange={e => set('paidAmount', e.target.value)}
                    />
                    {numPaid > 0 && numAmount > 0 && (
                      <p className="text-[10px] text-slate-400 mt-1.5 font-semibold">
                        Balance due: ₹{(numAmount - numPaid).toLocaleString()}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Mode + Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Payment Mode</Label>
                <select className="select" value={form.paymentMode} onChange={e => set('paymentMode', e.target.value)}>
                  {PAYMENT_MODES.map(m => <option key={m.value} value={m.value}>{m.emoji} {m.label}</option>)}
                </select>
              </div>
              <div>
                <Label>Transaction / Invoice Date</Label>
                <input
                  type="date"
                  className="input"
                  value={form.date}
                  onChange={e => set('date', e.target.value)}
                />
              </div>
            </div>

            {/* Due date — only for NET_30 */}
            {(form.paymentMode === 'NET_30' || form.status === 'PENDING') && (
              <div className="animate-fade-in">
                <Label>Payment Due Date</Label>
                <input
                  type="date"
                  className="input border-amber-200 dark:border-amber-800 focus:ring-amber-400/40"
                  value={form.dueDate}
                  onChange={e => set('dueDate', e.target.value)}
                />
                <Tip text="Set when this Net 30 / pending payment is due to the vendor." />
              </div>
            )}
          </div>

          {/* ── SECTION 4: Reference & Approval ── */}
          <div className="card p-5 space-y-4">
            <h2 className="section-title flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand" /> Reference & Approval
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Invoice / Bill Number</Label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    className="input pl-9 font-mono text-sm uppercase"
                    placeholder="INV-2026-0001"
                    value={form.invoiceNo}
                    onChange={e => set('invoiceNo', e.target.value.toUpperCase())}
                  />
                </div>
                <Tip text="From the supplier's tax invoice / purchase order." />
              </div>
              <div>
                <Label>Internal PO / Requisition Number</Label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    className="input pl-9 font-mono text-sm uppercase"
                    placeholder="PO-2026-0021"
                    value={form.poNumber}
                    onChange={e => set('poNumber', e.target.value.toUpperCase())}
                  />
                </div>
              </div>
              <div>
                <Label>Approved By</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    className="input pl-9"
                    placeholder="e.g. Priya Sharma (Operations Manager)"
                    value={form.approvedBy}
                    onChange={e => set('approvedBy', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Department / Cost Center</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    className="input pl-9"
                    placeholder="e.g. Engineering, HR, Facilities"
                    value={form.department}
                    onChange={e => set('department', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div>
              <Label>Notes / Remarks</Label>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                <textarea
                  rows={2}
                  className="input pl-9 resize-none"
                  placeholder="Any additional notes, delivery info, or justification..."
                  value={form.notes}
                  onChange={e => set('notes', e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* ── Live Preview ── */}
          {form.title && numAmount > 0 && (
            <div className="card border-brand/30 dark:border-brand/20 p-5 bg-brand/5 dark:bg-brand/5 space-y-3 animate-fade-in">
              <h2 className="text-xs font-extrabold text-brand uppercase tracking-wider">Entry Preview</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'Type',         value: form.type.replace('_', ' ') },
                  { label: 'Category',     value: form.category },
                  { label: 'Vendor',       value: vendors.find(v => v.id === form.vendorId)?.name || '—' },
                  { label: 'Total Amount', value: `₹${numAmount.toLocaleString()}`, mono: true, highlight: true },
                  // GST rows commented out:
                  // { label: 'Base (ex-GST)', value: `₹${baseAmount.toLocaleString()}`, mono: true },
                  // { label: 'GST 18%',       value: `+₹${gstAmount.toLocaleString()}`, mono: true, amber: true },
                  { label: 'Status',       value: form.status, success: form.status === 'PAID' },
                  { label: 'Mode',         value: form.paymentMode.replace('_', ' ') },
                  { label: 'Date',         value: form.date },
                ].map(item => (
                  <div key={item.label} className="bg-white dark:bg-slate-900 rounded-lg px-3 py-2 border border-slate-100 dark:border-slate-800">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{item.label}</p>
                    <p className={`text-sm font-bold mt-0.5 ${
                      item.mono ? 'font-mono' : ''
                    } ${
                      item.highlight ? 'text-slate-900 dark:text-white' :
                      item.success ? 'text-emerald-600' :
                      'text-slate-700 dark:text-slate-300'
                    }`}>
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Submit ── */}
          <button
            type="submit"
            disabled={!form.title || numAmount <= 0 || (vendors.length === 0)}
            className="btn-primary w-full justify-center text-sm py-3.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <CheckCircle2 className="w-5 h-5" />
            Save Entry to Khata Ledger
          </button>

          {vendors.length === 0 && (
            <p className="text-center text-xs text-amber-600 dark:text-amber-400 font-semibold">
              ⚠ Please{' '}
              <Link href="/vendors" className="underline">add a vendor</Link>
              {' '}before logging an entry.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
