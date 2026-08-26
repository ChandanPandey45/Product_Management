'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Sparkles,
  Building2,
  FileText,
  CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

export function HeroBanner() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-background text-foreground py-16 lg:py-24 border-b border-border">
      {/* Background Graphic Accents */}
      <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column Text Content */}
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          {/* Badge */}
          <Badge variant="outline" className="gap-2 px-3.5 py-1.5 rounded-full border-primary/40 bg-primary/10 text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Tranzita Systems • Official Enterprise Workplace Partner</span>
          </Badge>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Everything Your Workplace Needs.{' '}
            <span className="bg-gradient-to-r from-primary via-sky-400 to-amber-300 bg-clip-text text-transparent">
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
            <Link href="/products">
              <Button size="lg" className="gap-2 shadow-brand font-extrabold">
                <span>Shop Now</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>

            <Link href="/products">
              <Button variant="outline" size="lg" className="border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white">
                <span>Explore Categories</span>
              </Button>
            </Link>

            <Link href="/rfq">
              <Button variant="outline" size="lg" className="border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 gap-2">
                <FileText className="w-4 h-4" />
                <span>Request Quote (RFQ)</span>
              </Button>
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
          <Card className="bg-slate-900/80 backdrop-blur-xl border-slate-700/60 p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <span className="font-bold text-sm text-white">Tranzita Procurement Pass</span>
              </div>
              <Badge variant="success" className="uppercase">
                Active B2B Plan
              </Badge>
            </div>

            <div className="space-y-3">
              <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Sample Corporate Bundle</p>
                  <h4 className="font-bold text-sm text-white">Executive Pantry & Breakroom Pack</h4>
                </div>
                <span className="text-xs font-extrabold text-primary">₹4,999 / mo</span>
              </div>

              <div className="bg-slate-950/70 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Stationery & Desk Kit</p>
                  <h4 className="font-bold text-sm text-white">Gel Pens, Sticky Notes & A4 Paper</h4>
                </div>
                <span className="text-xs font-extrabold text-primary">₹2,499 / mo</span>
              </div>
            </div>

            {/* Live Stats */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-primary/10 border border-primary/30 p-3 rounded-2xl text-center">
                <span className="block text-2xl font-black text-primary">100+</span>
                <span className="text-[11px] text-slate-300 font-medium">In-Stock Products</span>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/30 p-3 rounded-2xl text-center">
                <span className="block text-2xl font-black text-amber-300">24 Hrs</span>
                <span className="text-[11px] text-slate-300 font-medium">Metro Dispatch</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
