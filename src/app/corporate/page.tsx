'use client';

import React from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Building2, Download, ShieldCheck, CreditCard, Users, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const PERKS = [
  {
    Icon: CreditCard,
    tone: 'bg-primary/10 text-primary',
    title: 'Net 30 Payment Terms',
    text: 'Order supplies instantly and settle payments via PO billing cycles within 30 days. Simplified cash flow for finance teams.',
  },
  {
    Icon: ShieldCheck,
    tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    title: 'Automated GST Compliance',
    text: 'Every invoice contains valid GSTIN tax credits for full input tax credit (ITC) claims across all 13 categories.',
  },
  {
    Icon: Users,
    tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    title: 'Dedicated Account Manager',
    text: 'Get single-point contact support for recurring orders, customized bulk pricing, and emergency delivery requests.',
  },
];

export default function CorporatePage() {
  const handleDownloadCatalogue = () => {
    toast.success('Tranzita Systems Corporate Procurement Catalogue 2026 (PDF) download started.');
  };

  return (
    <div className="py-10 sm:py-12 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-10">
        {/* Header Hero */}
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 rounded-3xl p-8 lg:p-12 text-white shadow-xl relative overflow-hidden border border-border">
          <div className="absolute -top-12 -right-12 w-80 h-80 rounded-full bg-primary/20 blur-3xl pointer-events-none" aria-hidden="true" />
          <div className="max-w-2xl space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 text-sky-300 text-xs font-bold uppercase tracking-wider border border-primary/30">
              <Building2 className="w-4 h-4" />
              <span>Enterprise Procurement Partner</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
              Corporate Purchasing & Net 30 Credit Solutions
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Empowering over 1,500+ enterprises across India with consolidated monthly billing, volume tier discounts, dedicated account managers, and scheduled breakroom restocks.
            </p>

            <div className="flex flex-wrap gap-3 pt-4">
              <Button size="lg" onClick={handleDownloadCatalogue} className="gap-2">
                <Download className="w-4 h-4" />
                <span>Download Product Catalogue (PDF)</span>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="gap-2 border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link href="/rfq">
                  <FileText className="w-4 h-4" />
                  <span>Submit RFQ Quote</span>
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Corporate Perks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PERKS.map(({ Icon, tone, title, text }) => (
            <Card key={title}>
              <CardContent className="p-6 space-y-3">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${tone}`}>
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="font-extrabold text-foreground text-base">{title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
