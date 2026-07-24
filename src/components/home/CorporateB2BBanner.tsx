'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, FileText, Download, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';

export function CorporateB2BBanner() {
  return (
    <section className="py-16 bg-gradient-to-r from-corporate-navy via-slate-900 to-tranzita-950 text-white">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Info */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider border border-amber-500/30">
            <Building2 className="w-4 h-4" />
            <span>Corporate Supply & B2B Solutions</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Simplify Procurement with Tranzita B2B Accounts
          </h2>

          <p className="text-slate-300 text-sm leading-relaxed max-w-xl">
            Custom pricing, automated Purchase Order (PO) processing, dedicated account managers, and scheduled monthly restocks for your office pantries and stationery rooms.
          </p>

          {/* Perks Grid */}
          <div className="grid grid-cols-2 gap-4 text-xs font-medium text-slate-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Net 30 Monthly Credit Terms</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Tiered Volume Price Breaks</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Complimentary Catalogue Download</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>GSTIN Tax Invoice Generation</span>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-wrap items-center gap-4 pt-4">
            <Link
              href="/rfq"
              className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold rounded-2xl text-xs flex items-center gap-2 shadow-lg transition-transform hover:scale-105"
            >
              <FileText className="w-4 h-4" />
              <span>Submit RFQ Quote Request</span>
            </Link>

            <Link
              href="/corporate"
              className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl text-xs flex items-center gap-2 border border-white/20 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download Product Catalogue</span>
            </Link>
          </div>
        </div>

        {/* Right Feature Card */}
        <div className="lg:col-span-5 bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-white/10">
            <h3 className="font-bold text-base text-white">RFQ Quick Calculator</h3>
            <span className="text-xs text-tranzita-300 font-semibold">Instant Estimator</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-300 block mb-1 font-medium">Select Supplies Category</label>
              <select className="w-full bg-slate-900 border border-slate-700 text-white p-2.5 rounded-xl">
                <option>Stationery & Office Tools</option>
                <option>Tea, Coffee & Pantry</option>
                <option>Cleaning & Housekeeping</option>
                <option>Office Electronics & Cable Hubs</option>
                <option>Ergonomic Office Furniture</option>
              </select>
            </div>

            <div>
              <label className="text-slate-300 block mb-1 font-medium">Estimated Monthly Order Volume</label>
              <input
                type="text"
                placeholder="e.g. 500 units / 50 Employee Seats"
                className="w-full bg-slate-900 border border-slate-700 text-white p-2.5 rounded-xl"
              />
            </div>

            <Link
              href="/rfq"
              className="block w-full text-center py-3 bg-tranzita-600 hover:bg-tranzita-700 text-white font-bold rounded-xl text-xs shadow-md mt-2"
            >
              Get Custom Quotation →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
