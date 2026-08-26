'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useKhata } from '@/context/KhataContext';
import {
  Plus, X, ArrowLeft, Phone, Mail, Building2,
  FileText, CheckCircle2, AlertCircle, Banknote
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';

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
          <Button onClick={() => setIsAddOpen(true)} className="text-xs gap-2 shadow-brand font-bold">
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
              <p className="text-2xl font-black text-foreground money">{vendors.length}</p>
            </div>
          </Card>

          <Card className="p-5 flex items-center gap-4 border-rose-500/30">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Total Dues</p>
              <p className="text-2xl font-black text-rose-600 dark:text-rose-400 money">₹{totalDues.toLocaleString()}</p>
            </div>
          </Card>

          <Card className="p-5 flex items-center gap-4 border-emerald-500/30">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">Settled Vendors</p>
              <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 money">{settledCount} / {vendors.length}</p>
            </div>
          </Card>
        </div>

        {/* ── Vendor Grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {vendors.map((v) => {
            const isSettled = v.pendingBalance <= 0;
            return (
              <Card key={v.id} className="p-5 space-y-4 hover:shadow-md transition-all duration-200 flex flex-col border-border">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Badge variant="secondary" className="mb-1.5">
                      {v.category}
                    </Badge>
                    <h3 className="font-bold text-foreground leading-tight truncate text-base">{v.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 font-medium">{v.contactPerson}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isSettled ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  }`}>
                    {isSettled ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                  </div>
                </div>

                {/* Contact */}
                <div className="space-y-1.5 text-xs text-muted-foreground py-3 border-y border-border/70">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> <span>{v.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" /> <span className="truncate">{v.email}</span>
                  </div>
                  <div className="font-mono text-[10px] text-muted-foreground">GSTIN: {v.gstin}</div>
                </div>

                {/* Balance summary */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Billed', value: v.totalBilled, color: 'text-foreground' },
                    { label: 'Paid', value: v.totalPaid, color: 'text-emerald-600 dark:text-emerald-400' },
                    { label: 'Balance', value: v.pendingBalance, color: v.pendingBalance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400' },
                  ].map((item) => (
                    <div key={item.label} className="bg-muted/60 rounded-xl p-2 border border-border/40">
                      <p className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-wider">{item.label}</p>
                      <p className={`money text-xs font-black ${item.color} mt-0.5`}>
                        {item.value < 0 ? '-' : ''}₹{Math.abs(item.value).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-auto pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedVendorId(v.id)}
                    className="text-xs flex-1 gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" /> Statement
                  </Button>
                  {!isSettled && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        const amt = prompt(`Payment amount for ${v.name}:`, v.pendingBalance.toString());
                        if (amt && !isNaN(Number(amt))) {
                          settleVendorPayment(v.id, Number(amt), 'UPI');
                        }
                      }}
                      className="text-xs flex-1 gap-1.5"
                    >
                      <Banknote className="w-3.5 h-3.5" /> Pay Dues
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* ── Vendor Statement Modal ── */}
        <Dialog open={!!selectedVendor} onOpenChange={() => setSelectedVendorId(null)}>
          {selectedVendor && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{selectedVendor.name}</DialogTitle>
                <DialogDescription>
                  Party Statement • Balance:{' '}
                  <span className={selectedVendor.pendingBalance > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                    {selectedVendor.pendingBalance > 0 ? `₹${selectedVendor.pendingBalance.toLocaleString()} due` : 'Settled'}
                  </span>
                </DialogDescription>
              </DialogHeader>
              <div className="max-h-[50vh] overflow-y-auto space-y-2 pr-1">
                {selectedVendorTxns.length === 0 ? (
                  <p className="text-center text-sm text-muted-foreground py-8">No transactions for this vendor yet.</p>
                ) : (
                  selectedVendorTxns.map(t => (
                    <div key={t.id} className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/40">
                      <div>
                        <p className="font-bold text-sm text-foreground">{t.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{t.date} • {t.id}</p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="money font-black text-sm text-foreground">₹{t.amount.toLocaleString()}</p>
                        <Badge variant={t.status === 'PAID' ? 'success' : 'warning'} className="mt-1">
                          {t.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </Dialog>

        {/* ── Add Vendor Modal ── */}
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogHeader>
            <DialogTitle>Add New Vendor Party</DialogTitle>
            <DialogDescription>Register a new office supplier to track credit and ledgers</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Company Name *</label>
              <Input
                required
                placeholder="Metro Pantry & Beverages"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Contact Person *</label>
                <Input
                  required
                  placeholder="Rahul Sharma"
                  value={formData.contactPerson}
                  onChange={e => setFormData({ ...formData, contactPerson: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Phone</label>
                <Input
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Email</label>
              <Input
                type="email"
                placeholder="billing@vendor.com"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">GSTIN *</label>
                <Input
                  required
                  className="uppercase font-mono text-xs"
                  placeholder="07AAAAA0000A1Z5"
                  value={formData.gstin}
                  onChange={e => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Category</label>
                <select
                  className="select"
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                >
                  {VENDOR_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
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
