'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  Plus, X, ArrowLeft, Phone, Mail, Building2,
  FileText, ChevronRight, CheckCircle2, AlertCircle, Banknote
} from 'lucide-react';

const VENDOR_CATEGORIES = [
  'Pantry & Beverages', 'Stationery & Paper',
  'Electronics & IT', 'Cleaning & Housekeeping',
  'Furniture & Breakroom', 'Utilities & Maintenance',
];

export default function VendorsPage() {
  const { vendors, addVendor, settleVendorPayment, getVendorTransactions } = useKhata();
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '', contactPerson: '', phone: '', email: '', gstin: '', category: 'Pantry & Beverages',
  });

  const selectedVendor = vendors.find(v => v.id === selectedVendorId);
  const selectedVendorTxns = selectedVendorId ? getVendorTransactions(selectedVendorId) : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addVendor(formData);
    setIsAddOpen(false);
    setFormData({ name: '', contactPerson: '', phone: '', email: '', gstin: '', category: 'Pantry & Beverages' });
  };

  const totalDues = vendors.reduce((s, v) => s + (v.pendingBalance > 0 ? v.pendingBalance : 0), 0);
  const settledCount = vendors.filter(v => v.pendingBalance <= 0).length;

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
              <span className="text-slate-700 dark:text-slate-300">Vendor Ledgers</span>
            </nav>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Supplier & Vendor Parties</h1>
            <p className="section-sub mt-1">Manage party accounts, outstanding dues, and payment settlements</p>
          </div>
          <button onClick={() => setIsAddOpen(true)} className="btn-primary text-xs">
            <Plus className="w-4 h-4" /> Add Vendor
          </button>
        </div>

        {/* ── Summary cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="card p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Vendors</p>
              <p className="text-2xl font-black text-slate-900 dark:text-white money">{vendors.length}</p>
            </div>
          </div>
          <div className="card p-5 flex items-center gap-4 border-rose-200/60 dark:border-rose-900/40">
            <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/30 text-rose-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Dues</p>
              <p className="text-2xl font-black text-rose-600 dark:text-rose-400 money">₹{totalDues.toLocaleString()}</p>
            </div>
          </div>
          <div className="card p-5 flex items-center gap-4 border-emerald-200/60 dark:border-emerald-900/40">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Settled Vendors</p>
              <p className="text-2xl font-black text-emerald-600 money">{settledCount} / {vendors.length}</p>
            </div>
          </div>
        </div>

        {/* ── Vendor Grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {vendors.map((v) => {
            const isSettled = v.pendingBalance <= 0;
            return (
              <div key={v.id} className="card p-5 space-y-4 hover:shadow-md transition-shadow duration-200 flex flex-col">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="badge-category mb-1.5 inline-flex">{v.category}</span>
                    <h3 className="font-bold text-slate-900 dark:text-white leading-tight truncate">{v.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{v.contactPerson}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isSettled ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' : 'bg-rose-100 dark:bg-rose-900/30 text-rose-600'
                  }`}>
                    {isSettled ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                  </div>
                </div>

                {/* Contact */}
                <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400 py-3 border-y border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" /> <span>{v.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" /> <span className="truncate">{v.email}</span>
                  </div>
                  <div className="font-mono text-[10px] text-slate-400">GSTIN: {v.gstin}</div>
                </div>

                {/* Balance summary */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Billed', value: v.totalBilled, color: 'text-slate-700 dark:text-slate-200' },
                    { label: 'Paid', value: v.totalPaid, color: 'text-emerald-600' },
                    { label: 'Balance', value: v.pendingBalance, color: v.pendingBalance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600' },
                  ].map((item) => (
                    <div key={item.label} className="bg-slate-50 dark:bg-slate-800/60 rounded-lg p-2">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{item.label}</p>
                      <p className={`money text-xs font-black ${item.color} mt-0.5`}>
                        {item.value < 0 ? '-' : ''}₹{Math.abs(item.value).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-auto pt-1">
                  <button
                    onClick={() => setSelectedVendorId(v.id)}
                    className="btn-secondary text-xs flex-1"
                  >
                    <FileText className="w-3.5 h-3.5" /> Statement
                  </button>
                  {!isSettled && (
                    <button
                      onClick={() => {
                        const amt = prompt(`Payment amount for ${v.name}:`, v.pendingBalance.toString());
                        if (amt && !isNaN(Number(amt))) {
                          settleVendorPayment(v.id, Number(amt), 'UPI');
                        }
                      }}
                      className="btn-danger text-xs flex-1"
                    >
                      <Banknote className="w-3.5 h-3.5" /> Pay
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Vendor Statement Modal ── */}
        {selectedVendor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="card w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl animate-slide-up">
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 shrink-0">
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white">{selectedVendor.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Party Statement · Balance: <span className={selectedVendor.pendingBalance > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                      {selectedVendor.pendingBalance > 0 ? `₹${selectedVendor.pendingBalance.toLocaleString()} due` : 'Settled'}
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedVendorId(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="overflow-y-auto flex-1 p-6 space-y-2">
                {selectedVendorTxns.length === 0 ? (
                  <p className="text-center text-sm text-slate-400 py-8">No transactions for this vendor yet.</p>
                ) : selectedVendorTxns.map(t => (
                  <div key={t.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-800/30">
                    <div>
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">{t.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{t.date} · {t.id}</p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="money font-black text-sm text-slate-900 dark:text-white">₹{t.amount.toLocaleString()}</p>
                      <span className={t.status === 'PAID' ? 'badge-paid inline-flex mt-1' : 'badge-pending inline-flex mt-1'}>
                        {t.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Add Vendor Modal ── */}
        {isAddOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="card w-full max-w-md shadow-2xl animate-slide-up">
              <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Add New Vendor</h3>
                <button onClick={() => setIsAddOpen(false)} className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Company Name *</label>
                  <input required className="input" placeholder="Metro Pantry & Beverages" value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Contact Person *</label>
                    <input required className="input" placeholder="Rahul Sharma" value={formData.contactPerson}
                      onChange={e => setFormData({ ...formData, contactPerson: e.target.value })} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Phone</label>
                    <input className="input" placeholder="+91 98765 43210" value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Email</label>
                  <input type="email" className="input" placeholder="billing@vendor.com" value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">GSTIN *</label>
                    <input required className="input uppercase" placeholder="07AAAAA0000A1Z5" value={formData.gstin}
                      onChange={e => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Category</label>
                    <select className="select" value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}>
                      {VENDOR_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn-primary w-full justify-center mt-2">
                  Save Vendor Party
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
