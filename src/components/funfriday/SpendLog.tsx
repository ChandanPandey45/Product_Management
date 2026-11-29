'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useKhata } from '@/context/KhataContext';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { inr } from '@/components/charts/chart-utils';
import type { TransactionType } from '@/data/khataData';
import { FUN_FRIDAY_PREFIX, isoDate } from '@/lib/funfriday/planner';

export interface SpendDraft {
  amount: string;
  vendor: string;
  note: string;
}

const VENDORS = ['Zomato', 'Swiggy', 'Other'];

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-bold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

/** Records Fun Friday orders in the expense ledger and lists the ones already there. */
export function SpendLog({ entries, draft }: {
  entries: TransactionType[];
  /** Filled in when a suggestion is marked as ordered. */
  draft: SpendDraft | null;
}) {
  const { refreshTransactions } = useKhata();
  const [date, setDate] = useState(() => isoDate(new Date()));
  const [amount, setAmount] = useState('');
  const [vendor, setVendor] = useState(VENDORS[0]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [limit, setLimit] = useState(8);

  useEffect(() => {
    if (!draft) return;
    setAmount(draft.amount);
    setVendor(draft.vendor);
    setNote(draft.note);
    setDate(isoDate(new Date()));
  }, [draft]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(amount);
    if (!(value > 0) || !date) return;
    setSaving(true);
    const ref = `${FUN_FRIDAY_PREFIX}${Date.now().toString(36).toUpperCase()}`;
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refId: ref,
          invoiceNo: ref,
          type: 'EXPENSE',
          title: `Fun Friday: ${note.trim() || 'office food order'}`.slice(0, 150),
          category: 'Pantry & Beverages',
          vendorName: vendor === 'Other' ? 'Fun Friday vendor' : vendor,
          amount: value,
          paidAmount: value,
          status: 'PAID',
          paymentMode: 'UPI',
          date,
          notes: note.trim() || undefined,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) throw new Error('Not saved');
      setAmount('');
      setNote('');
      toast.success(`Saved ${inr(value)} to Expenses`);
      await refreshTransactions().catch(() => toast.error('Saved, but the list could not be reloaded. Refresh the page.'));
    } catch {
      toast.error('Could not save the order. Please try again.');
    }
    setSaving(false);
  };

  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <Card id="fun-friday-spend" className="scroll-mt-24 space-y-5 p-6">
      <div>
        <h2 className="section-title">Spend log</h2>
        <p className="section-sub mt-0.5">Record what you actually paid. It counts against that month&apos;s budget.</p>
      </div>

      <form onSubmit={save} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[10rem_9rem_10rem_1fr_auto] lg:items-end">
        <Field label="Date">
          <Input type="date" required value={date} onChange={e => setDate(e.target.value)} />
        </Field>
        <Field label="Amount paid (₹)">
          <Input type="number" inputMode="decimal" min="1" step="any" required value={amount} onChange={e => setAmount(e.target.value)} />
        </Field>
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-muted-foreground">Ordered from</span>
          <Select ariaLabel="Ordered from" value={vendor} onValueChange={setVendor} options={VENDORS.map(v => ({ value: v, label: v }))} />
        </div>
        <Field label="What was ordered">
          <Input value={note} maxLength={120} placeholder="e.g. Biryani for 58" onChange={e => setNote(e.target.value)} />
        </Field>
        <Button type="submit" className="gap-2" disabled={saving}>
          <Plus className="h-4 w-4" /> {saving ? 'Saving…' : 'Save'}
        </Button>
      </form>

      {sorted.length === 0 ? (
        <p className="py-6 text-center text-sm font-semibold text-muted-foreground">No Fun Friday orders recorded yet.</p>
      ) : (
        <ul className="divide-y divide-border/70">
          {sorted.slice(0, limit).map(t => (
            <li key={t.id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-muted-foreground">{longDate(t.date)} · {t.vendorName}</p>
                <p className="mt-0.5 break-words text-sm font-semibold text-foreground">{t.title}</p>
              </div>
              <p className="money shrink-0 text-sm font-black text-foreground sm:text-base">{inr(t.amount)}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {sorted.length > limit && <Button variant="outline" size="sm" onClick={() => setLimit(limit + 20)}>Show more</Button>}
        <Link href="/expenses" className="text-xs font-bold text-primary hover:underline">Edit or delete entries in Expenses</Link>
      </div>
    </Card>
  );
}
