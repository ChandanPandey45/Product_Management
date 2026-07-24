'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, Globe, ShieldCheck, Award, Users, CheckCircle2 } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="py-12 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-bold text-tranzita-600 dark:text-tranzita-400 uppercase tracking-widest">
            About Tranzita Systems
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Empowering Modern Workplaces Across India
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            Tranzita Systems is an enterprise corporate office supplies and breakroom marketplace.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Company Profile</h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Headquartered in Cyber City, Gurugram, Tranzita Systems delivers end-to-end office essentials including gourmet breakfast items, premium coffee beans, stationery, hygiene tools, and workplace ergonomics.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-tranzita-600" />
              <span>Official Website: </span>
              <a href="https://www.tranzita.com/" target="_blank" rel="noreferrer" className="text-tranzita-600 hover:underline">
                https://www.tranzita.com/
              </a>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>100% Verified Manufacturers</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
