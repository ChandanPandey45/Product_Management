'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Truck,
  Building2,
  FileText,
  CheckCircle2,
  Percent
} from 'lucide-react';

export function HeroBanner() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-corporate-navy via-slate-900 to-tranzita-950 text-white py-16 lg:py-24">
      {/* Background Graphic Accents */}
      <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-tranzita-500/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-96 h-96 rounded-full bg-corporate-blue/30 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column Text Content */}
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-tranzita-500/10 border border-tranzita-500/30 text-tranzita-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Tranzita Systems • Official Enterprise Workplace Partner</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Everything Your Workplace Needs.{' '}
            <span className="bg-gradient-to-r from-tranzita-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">
              Delivered.
            </span>
          </h1>

          {/* Subheading */}
          <p className="text-lg sm:text-xl text-slate-300 font-medium">
            Breakfast • Pantry • Stationery • Office Essentials • Electronics
          </p>

          <p className="text-sm text-slate-400 max-w-xl leading-relaxed mx-auto lg:mx-0">
            Streamline your company procurement with over 100+ high-quality products, scheduled express dispatch, Net 30 credit lines, and automated GST tax invoices.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
            <Link
              href="/products"
              className="px-6 py-3.5 bg-tranzita-500 hover:bg-tranzita-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-tranzita-500/30 flex items-center gap-2 transition-all hover:scale-105"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href="/products"
              className="px-6 py-3.5 bg-slate-800/80 hover:bg-slate-800 text-white border border-slate-700 rounded-2xl font-bold text-sm flex items-center gap-2 transition-all hover:border-tranzita-400"
            >
              <span>Explore Categories</span>
            </Link>

            <Link
              href="/rfq"
              className="px-6 py-3.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-2xl font-bold text-sm flex items-center gap-2 transition-all"
            >
              <FileText className="w-4 h-4" />
              <span>Request Quote (RFQ)</span>
            </Link>
          </div>

          {/* Trust Highlights */}
          <div className="pt-6 border-t border-slate-800 grid grid-cols-3 gap-4 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>1,500+ Corporate Clients</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Tiered Bulk Discounts</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Instant GST Billing</span>
            </div>
          </div>
        </div>

        {/* Right Column Glassmorphism Feature Card */}
        <div className="lg:col-span-5 relative">
          <div className="bg-white/10 dark:bg-slate-800/40 backdrop-blur-xl border border-white/20 dark:border-slate-700/50 rounded-3xl p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-tranzita-400" />
                <span className="font-bold text-sm text-white">Tranzita Procurement Pass</span>
              </div>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                Active B2B Plan
              </span>
            </div>

            <div className="space-y-3">
              <div className="bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Sample Corporate Bundle</p>
                  <h4 className="font-bold text-sm text-white">Executive Pantry & Breakroom Pack</h4>
                </div>
                <span className="text-xs font-extrabold text-tranzita-400">₹4,999 / mo</span>
              </div>

              <div className="bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Stationery & Desk Kit</p>
                  <h4 className="font-bold text-sm text-white">Gel Pens, Sticky Notes & A4 Paper</h4>
                </div>
                <span className="text-xs font-extrabold text-tranzita-400">₹2,499 / mo</span>
              </div>
            </div>

            {/* Live Stats */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-tranzita-600/20 border border-tranzita-500/30 p-3 rounded-2xl text-center">
                <span className="block text-2xl font-black text-tranzita-300">100+</span>
                <span className="text-[11px] text-slate-300 font-medium">In-Stock Products</span>
              </div>
              <div className="bg-amber-500/20 border border-amber-500/30 p-3 rounded-2xl text-center">
                <span className="block text-2xl font-black text-amber-300">24 Hrs</span>
                <span className="text-[11px] text-slate-300 font-medium">Metro Dispatch</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
