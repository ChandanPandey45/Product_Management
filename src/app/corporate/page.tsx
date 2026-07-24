'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, Download, ShieldCheck, CreditCard, Truck, Users, ArrowRight, FileText } from 'lucide-react';

export default function CorporatePage() {
  const handleDownloadCatalogue = () => {
    alert('Tranzita Systems Corporate Procurement Catalogue 2026 (PDF) download started!');
  };

  return (
    <div className="py-12 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-12">
        {/* Header Hero */}
        <div className="bg-gradient-to-r from-corporate-navy via-slate-900 to-tranzita-950 rounded-3xl p-8 lg:p-12 text-white shadow-2xl relative overflow-hidden">
          <div className="max-w-2xl space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tranzita-500/20 text-tranzita-300 text-xs font-bold uppercase tracking-wider border border-tranzita-500/30">
              <Building2 className="w-4 h-4" />
              <span>Enterprise Procurement Partner</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
              Corporate Purchasing & Net 30 Credit Solutions
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Empowering over 1,500+ enterprises across India with consolidated monthly billing, volume tier discounts, dedicated account managers, and scheduled breakroom restocks.
            </p>

            <div className="flex flex-wrap gap-4 pt-4">
              <button
                onClick={handleDownloadCatalogue}
                className="px-6 py-3.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold rounded-2xl text-xs flex items-center gap-2 shadow-lg transition-transform hover:scale-105"
              >
                <Download className="w-4 h-4" />
                <span>Download Product Catalogue (PDF)</span>
              </button>

              <Link
                href="/rfq"
                className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl text-xs border border-white/20 flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                <span>Submit RFQ Quote</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Corporate Perks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-tranzita-100 text-tranzita-600 flex items-center justify-center font-bold">
              <CreditCard className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Net 30 Payment Terms</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Order supplies instantly and settle payments via PO billing cycles within 30 days. Simplified cash flow for finance teams.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Automated GST Compliance</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every invoice contains valid GSTIN tax credits for full input tax credit (ITC) claims across all 13 categories.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Dedicated Account Manager</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Get single-point contact support for recurring orders, customized bulk pricing, and emergency delivery requests.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
