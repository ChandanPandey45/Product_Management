'use client';

import React from 'react';
import { Globe, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function AboutPage() {
  return (
    <div className="py-10 sm:py-12 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-10">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-bold text-primary uppercase tracking-widest">
            About Tranzita Systems
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Empowering Modern Workplaces Across India
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Tranzita Systems is an enterprise corporate office supplies and breakroom marketplace.
          </p>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8 space-y-6">
            <h2 className="text-xl font-bold text-foreground">Company Profile</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Headquartered in Cyber City, Gurugram, Tranzita Systems delivers end-to-end office essentials including gourmet breakfast items, premium coffee beans, stationery, hygiene tools, and workplace ergonomics.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold pt-4 border-t border-border">
              <div className="flex flex-wrap items-center gap-2 text-foreground">
                <Globe className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Official Website:</span>
                <a href="https://www.tranzita.com/" target="_blank" rel="noreferrer" className="text-primary hover:underline break-all">
                  https://www.tranzita.com/
                </a>
              </div>
              <div className="flex items-center gap-2 text-foreground">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>100% Verified Manufacturers</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
