'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Building2, FileText, Download, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

const CATEGORY_OPTIONS = [
  'Stationery & Office Tools',
  'Tea, Coffee & Pantry',
  'Cleaning & Housekeeping',
  'Office Electronics & Cable Hubs',
  'Ergonomic Office Furniture',
].map((c) => ({ value: c, label: c }));

const PERKS = [
  'Net 30 Monthly Credit Terms',
  'Tiered Volume Price Breaks',
  'Complimentary Catalogue Download',
  'GSTIN Tax Invoice Generation',
];

export function CorporateB2BBanner() {
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0].value);
  const [volume, setVolume] = useState('');

  return (
    <section className="py-14 sm:py-16 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Info */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-sky-300 text-xs font-bold uppercase tracking-wider border border-primary/30">
            <Building2 className="w-4 h-4" />
            <span>Corporate Supply & B2B Solutions</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Simplify Procurement with Tranzita B2B Accounts
          </h2>

          <p className="text-slate-300 text-sm leading-relaxed max-w-xl">
            Custom pricing, automated Purchase Order (PO) processing, dedicated account managers, and scheduled monthly restocks for your office pantries and stationery rooms.
          </p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-medium text-slate-200">
            {PERKS.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{p}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" className="gap-2">
              <Link href="/rfq">
                <FileText className="w-4 h-4" />
                <span>Submit RFQ Quote Request</span>
              </Link>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className="gap-2 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link href="/corporate">
                <Download className="w-4 h-4" />
                <span>Download Product Catalogue</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Right Feature Card */}
        <div className="lg:col-span-5 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 shadow-2xl space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-white/10">
            <h3 className="font-bold text-base text-white">RFQ Quick Calculator</h3>
            <span className="text-xs text-sky-300 font-semibold">Instant Estimator</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <span className="text-slate-300 block mb-1.5 font-medium">Select Supplies Category</span>
              <Select
                ariaLabel="Supplies category"
                value={category}
                onValueChange={setCategory}
                options={CATEGORY_OPTIONS}
                className="bg-slate-900 border-slate-700 text-white hover:bg-slate-800"
              />
            </div>

            <div>
              <label htmlFor="rfq-volume" className="text-slate-300 block mb-1.5 font-medium">
                Estimated Monthly Order Volume
              </label>
              <Input
                id="rfq-volume"
                type="text"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                placeholder="e.g. 500 units / 50 Employee Seats"
                className="bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 text-xs"
              />
            </div>

            <Button asChild className="w-full">
              <Link href="/rfq">Get Custom Quotation →</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
