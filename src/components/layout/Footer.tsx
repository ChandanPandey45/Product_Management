'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';

const LINKS = [
  { href: '/', label: 'Dashboard' },
  { href: '/expenses', label: 'Expenses' },
  { href: '/vendors', label: 'Vendors' },
  { href: '/slip', label: 'Slip Generator' },
  { href: '/blinkit', label: 'Blinkit' },
  { href: '/gyan', label: 'Gyan Fresh' },
  { href: '/fun-friday', label: 'Fun Friday' },
  { href: '/extension', label: 'Sync Extension' },
  { href: '/logs', label: 'Logs' },
  { href: '/reports', label: 'Reports' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-card text-muted-foreground border-t border-border">
      <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Logo className="h-10" />
          <p className="text-[10px] uppercase tracking-wider font-semibold border-l border-border pl-3">Office Expenses</p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-primary transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col md:items-end gap-1 text-xs">
          <a
            href="https://www.tranzita.com/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
          >
            <ExternalLink className="w-3 h-3" /> www.tranzita.com
          </a>
          <span>&copy; {year} Tranzita Systems Pvt. Ltd.</span>
        </div>
      </div>
    </footer>
  );
}
