'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FileText, Users, BarChart3, ClipboardList,
  Plus, Menu, X, User, ChevronDown, LogOut, ReceiptText, Sparkles
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BlinkitIntegrationModal } from '@/components/blinkit/BlinkitIntegrationModal';
import { ThemeColorPicker } from '@/components/ui/theme-color-picker';
import { Button } from '@/components/ui/button';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Expenses', href: '/expenses', icon: FileText },
  { label: 'Vendors', href: '/vendors', icon: Users },
  { label: 'Slip Generator', href: '/slip', icon: ReceiptText },
  { label: 'Logs', href: '/logs', icon: ClipboardList },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
];

export function Header() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isBlinkitOpen, setIsBlinkitOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Main navbar */}
      <div className="bg-background/95 backdrop-blur-xl border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-black text-base shadow-brand group-hover:scale-105 transition-all duration-300">
              T
            </div>
            <div className="hidden sm:block">
              <div className="flex items-baseline gap-1.5">
                <span className="font-black text-lg tracking-tight text-foreground leading-none">Tranzita</span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-md leading-none">KHATA</span>
              </div>
              <p className="text-[9px] text-muted-foreground font-semibold tracking-wider uppercase mt-0.5">Office Expense & Vendor System</p>
            </div>
          </Link>

          {/* Desktop nav pills */}
          <nav className="hidden md:flex items-center gap-1 bg-muted/60 p-1 rounded-2xl border border-border/60">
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
            <Link href="/add-entry" className="hidden sm:inline-flex">
              <Button size="sm" className="gap-1.5 shadow-brand">
                <Plus className="w-4 h-4" />
                Log Entry
              </Button>
            </Link>

            {/* Dynamic Theme Color Customizer */}
            <ThemeColorPicker />

            {/* User dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 h-9 px-2.5 rounded-xl border border-border bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="w-6 h-6 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-[10px] font-black">
                  {user ? user.name.charAt(0) : <User className="w-3.5 h-3.5" />}
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
              </button>

              {isUserMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 card shadow-xl py-1 z-50 animate-slide-up border border-border bg-card"
                  onMouseLeave={() => setIsUserMenuOpen(false)}
                >
                  {user ? (
                    <>
                      <div className="px-4 py-3 border-b border-border">
                        <p className="font-bold text-sm text-foreground truncate">{user.name}</p>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{user.email}</p>
                      </div>
                      <button
                        onClick={() => { logout(); setIsUserMenuOpen(false); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Sign Out
                      </button>
                    </>
                  ) : (
                    <div className="px-4 py-3 text-xs text-muted-foreground text-center">Guest User</div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile hamburger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-1 animate-fade-in">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                    }`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </Link>
              );
            })}
            <Link
              href="/add-entry"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-primary bg-primary/10 hover:bg-primary/20 transition-colors"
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
