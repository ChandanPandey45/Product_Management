'use client';

import React from 'react';
import Link from 'next/link';
import { LayoutDashboard, FileText, Users, BarChart3, Plus, ExternalLink, Shield } from 'lucide-react';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-corporate-navy text-slate-400 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">

          {/* Brand */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center text-white font-black text-base shadow-brand">
                T
              </div>
              <div>
                <span className="font-black text-white text-lg tracking-tight">Tranzita Khata</span>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Office Expense Ledger</p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
              Track workplace supply expenses, vendor balances, and monthly category budgets — all in one place.
            </p>
            <a
              href="https://www.tranzita.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-tranzita-400 hover:text-tranzita-300 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              www.tranzita.com
            </a>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-4 space-y-4">
            <h4 className="text-[11px] font-extrabold text-white uppercase tracking-widest">Khata Modules</h4>
            <ul className="space-y-2.5">
              {[
                { href: '/', label: 'Dashboard', icon: LayoutDashboard },
                { href: '/expenses', label: 'Expense Ledger', icon: FileText },
                { href: '/vendors', label: 'Vendor Party Accounts', icon: Users },
                { href: '/reports', label: 'Reports & Audit', icon: BarChart3 },
                { href: '/add-entry', label: '+ Log New Entry', icon: Plus },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2.5 text-sm text-slate-400 hover:text-white transition-colors group"
                  >
                    <item.icon className="w-3.5 h-3.5 text-slate-600 group-hover:text-tranzita-400 transition-colors" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-3 space-y-4">
            <h4 className="text-[11px] font-extrabold text-white uppercase tracking-widest">Contact & Info</h4>
            <ul className="space-y-2.5 text-sm">
              {/* <li className="flex items-center gap-2 text-emerald-400 font-semibold">
                <Shield className="w-3.5 h-3.5" /> GST Compliant (18% ITC)
              </li> */}
              <li>CyberCity, DLF Phase 3, Gurugram</li>
              <li>
                <a href="mailto:support@tranzita.com" className="hover:text-white transition-colors">
                  support@tranzita.com
                </a>
              </li>
              <li>
                <a href="tel:+919876543210" className="hover:text-white transition-colors">
                  +91 98765 43210
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <span>© {year} Tranzita Systems Pvt. Ltd. All rights reserved.</span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse-slow" />
            Workplace Expense & Vendor Khata System
          </span>
        </div>
      </div>
    </footer>
  );
}
