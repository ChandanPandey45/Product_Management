'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FileText, Users, BarChart3, ClipboardList,
  Plus, Sun, Moon, Menu, X, User, ChevronDown, LogOut, Settings,
  ExternalLink
} from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { BlinkitIntegrationModal } from '@/components/blinkit/BlinkitIntegrationModal';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Expenses', href: '/expenses', icon: FileText },
  { label: 'Vendors', href: '/vendors', icon: Users },
  { label: 'Logs', href: '/logs', icon: ClipboardList },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
];

export function Header() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isBlinkitOpen, setIsBlinkitOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Announcement bar */}
      {/* <div className="bg-corporate-navy text-white px-4 py-1.5 text-[11px] font-medium">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse-slow" />
            <span className="text-slate-300">Tranzita Systems &middot; Office Expense & Vendor Khata Tracker</span>
          </div>
          <a
            href="https://www.tranzita.com/"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:flex items-center gap-1 text-tranzita-300 hover:text-white transition-colors font-semibold"
          >
            www.tranzita.com <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div> */}

      {/* Main navbar */}
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/70 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center text-white font-black text-base shadow-brand group-hover:shadow-glow transition-all duration-300">
              T
            </div>
            <div className="hidden sm:block">
              <div className="flex items-baseline gap-1.5">
                <span className="font-black text-lg tracking-tight text-slate-900 dark:text-white leading-none">Tranzita</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-brand/10 text-brand dark:text-tranzita-400 border border-brand/20 rounded-md leading-none">KHATA</span>
              </div>
              <p className="text-[9px] text-slate-400 font-semibold tracking-wider uppercase mt-0.5">Office Expense Ledger</p>
            </div>
          </Link>

          {/* Desktop nav pills */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/60 p-1 rounded-2xl border border-slate-200/50 dark:border-slate-700/50">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={isActive ? 'nav-pill-active' : 'nav-pill-inactive'}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Blinkit Quick Sync CTA */}
            <button
              onClick={() => setIsBlinkitOpen(true)}
              className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-sm transition-all hover:scale-105 active:scale-95"
              title="Sync Blinkit Orders"
            >
              <span className="w-4 h-4 rounded-full bg-slate-950 text-amber-400 text-[10px] font-black flex items-center justify-center">b</span>
              <span className="hidden lg:inline">Blinkit Sync</span>
            </button>

            {/* Add Entry CTA */}
            <Link href="/add-entry" className="btn-primary text-xs px-4 py-2 hidden sm:inline-flex">
              <Plus className="w-4 h-4" />
              Log Entry
            </Link>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Toggle theme"
            >
              {theme === 'dark'
                ? <Sun className="w-4.5 h-4.5 text-amber-400" />
                : <Moon className="w-4.5 h-4.5" />
              }
            </button>

            {/* User dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <div className="w-6 h-6 rounded-lg bg-brand-gradient flex items-center justify-center text-white text-[10px] font-black">
                  {user ? user.name.charAt(0) : <User className="w-3.5 h-3.5" />}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {isUserMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 card shadow-xl py-1 z-50 animate-slide-up"
                  onMouseLeave={() => setIsUserMenuOpen(false)}
                >
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{user.name}</p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
                      </div>
                      <button
                        onClick={() => { logout(); setIsUserMenuOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Sign Out
                      </button>
                    </>
                  ) : (
                    <div className="px-4 py-3 text-xs text-slate-500 text-center">Guest User</div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1 animate-fade-in">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${isActive
                    ? 'bg-brand/10 text-brand dark:text-tranzita-400'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </Link>
              );
            })}
            <Link
              href="/add-entry"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-brand bg-brand/5 hover:bg-brand/10 transition-colors"
            >
              <Plus className="w-4 h-4" /> Log New Entry
            </Link>
          </div>
        )}
      </div>
      {/* Blinkit Sync Modal */}
      <BlinkitIntegrationModal
        isOpen={isBlinkitOpen}
        onClose={() => setIsBlinkitOpen(false)}
      />
    </header>
  );
}
