'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, FileText, Users, BarChart3, ClipboardList,
  Plus, Menu, X, User, ChevronDown, LogOut, ReceiptText, Sparkles, Sun, Moon, Package, PackageSearch, LineChart as LineChartIcon, Milk, PartyPopper
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/layout/Logo';
import { BlinkitIntegrationModal } from '@/components/blinkit/BlinkitIntegrationModal';
import { AmazonSyncModal } from '@/components/amazon/AmazonSyncModal';
import { useLocalSync } from '@/lib/useLocalSync';
import { ThemeColorPicker } from '@/components/ui/theme-color-picker';
import { useTheme } from '@/context/ThemeContext';
import { Button } from '@/components/ui/button';

type NavItem = { label: string; href: string; icon: React.ComponentType<{ className?: string }> };

const PRIMARY_NAV: NavItem[] = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Expenses', href: '/expenses', icon: FileText },
  { label: 'Vendors', href: '/vendors', icon: Users },
  { label: 'Slips', href: '/slip', icon: ReceiptText },
];

const NAV_GROUPS: { label: string; icon: NavItem['icon']; items: NavItem[] }[] = [
  {
    label: 'Sources',
    icon: Sparkles,
    items: [
      { label: 'Blinkit', href: '/blinkit', icon: Sparkles },
      { label: 'Amazon', href: '/amazon', icon: Package },
      { label: 'Gyan Fresh', href: '/gyan', icon: Milk },
      { label: 'Fun Friday', href: '/fun-friday', icon: PartyPopper },
    ],
  },
  {
    label: 'Analysis',
    icon: LineChartIcon,
    items: [
      { label: 'Insights', href: '/analytics', icon: LineChartIcon },
      { label: 'Products', href: '/product-insights', icon: PackageSearch },
      { label: 'Reports', href: '/reports', icon: BarChart3 },
      { label: 'Logs', href: '/logs', icon: ClipboardList },
    ],
  },
];

// Flat list used by the mobile menu.
const NAV_ITEMS: NavItem[] = [...PRIMARY_NAV, ...NAV_GROUPS.flatMap(g => g.items)];

const isActivePath = (pathname: string, href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

function NavDropdown({ group, pathname }: { group: (typeof NAV_GROUPS)[number]; pathname: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const Icon = group.icon;
  const active = group.items.some(i => isActivePath(pathname, i.href));

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        className={active ? 'nav-pill-active' : 'nav-pill-inactive'}
      >
        <Icon className="w-3.5 h-3.5" />
        <span>{group.label}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" className="absolute left-0 top-full mt-2 min-w-[180px] rounded-2xl border border-border bg-card p-1.5 shadow-xl z-50 animate-fade-in">
          {group.items.map(item => {
            const ItemIcon = item.icon;
            const itemActive = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                role="menuitem"
                aria-current={itemActive ? 'page' : undefined}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${itemActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
              >
                <ItemIcon className="w-4 h-4" /> {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isBlinkitOpen, setIsBlinkitOpen] = useState(false);
  const [isAmazonOpen, setIsAmazonOpen] = useState(false);
  const canSync = useLocalSync();
  const { theme, toggleTheme } = useTheme();
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isUserMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setIsUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsUserMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [isUserMenuOpen]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsMobileMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isMobileMenuOpen]);

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Main navbar */}
      <div className="bg-background/95 backdrop-blur-xl border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

          {/* Brand */}
          <Link href="/" className="flex items-center gap-1.5 group shrink-0">
            {/* Phones have no room for the wordmark beside the header buttons, so they get the mark. */}
            <img src="/logo-mark.svg" alt="Tranzita" width={36} height={36} className="sm:hidden" />
            <Logo className="hidden sm:block h-11 transition-transform duration-300 group-hover:scale-105" />
            <span className="hidden sm:inline text-[10px] font-extrabold px-1.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-md leading-none">EXPENSES</span>
          </Link>

          {/* Desktop nav pills */}
          <nav aria-label="Primary" className="hidden xl:flex items-center gap-1 bg-muted/60 p-1 rounded-2xl border border-border/60">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={isActive ? 'nav-pill-active' : 'nav-pill-inactive'}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {NAV_GROUPS.map(group => <NavDropdown key={group.label} group={group} pathname={pathname} />)}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 shrink-0">
            {canSync && (<>
            {/* Blinkit quick sync (secondary) */}
            <button
              type="button"
              onClick={() => setIsBlinkitOpen(true)}
              className="h-9 px-2.5 rounded-xl border border-border bg-muted/50 hover:bg-muted text-foreground text-xs font-bold flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Sync Blinkit Orders"
              aria-label="Sync Blinkit orders"
            >
              <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center">b</span>
              <span className="hidden 2xl:inline">Sync</span>
            </button>

            {/* Amazon quick sync (secondary) */}
            <button
              type="button"
              onClick={() => setIsAmazonOpen(true)}
              className="h-9 px-2.5 rounded-xl border border-border bg-muted/50 hover:bg-muted text-foreground text-xs font-bold flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Sync Amazon Orders"
              aria-label="Sync Amazon orders"
            >
              <span className="w-4 h-4 rounded-full bg-orange-500 text-slate-950 text-[10px] font-black flex items-center justify-center">a</span>
              <span className="hidden 2xl:inline">Sync</span>
            </button>

            </>)}

            {/* Add Entry CTA */}
            <Link href="/add-entry" className="hidden 2xl:inline-flex">
              <Button size="sm" className="gap-1.5 shadow-brand">
                <Plus className="w-4 h-4" />
                Log Entry
              </Button>
            </Link>
            <Link
              href="/add-entry"
              aria-label="Log entry"
              title="Log Entry"
              className="hidden sm:flex 2xl:hidden w-9 h-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-brand hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
            </Link>

            {/* Dynamic Theme Color Customizer */}
            <ThemeColorPicker />

            {/* Light / dark toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 flex items-center justify-center rounded-xl border border-border bg-muted/50 hover:bg-muted text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* User dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={isUserMenuOpen}
                aria-label="User menu"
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
                  role="menu"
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
              type="button"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="xl:hidden w-9 h-9 flex items-center justify-center rounded-xl hover:bg-muted transition-colors"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {isMobileMenuOpen && (
          <nav id="mobile-nav" aria-label="Mobile" className="xl:hidden border-t border-border bg-card px-4 py-3 space-y-1 animate-fade-in">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-current={isActive ? 'page' : undefined}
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
          </nav>
        )}
      </div>

      <AmazonSyncModal isOpen={isAmazonOpen} onClose={() => setIsAmazonOpen(false)} />

      {/* Blinkit Sync Modal */}
      <BlinkitIntegrationModal
        isOpen={isBlinkitOpen}
        onClose={() => setIsBlinkitOpen(false)}
      />
    </header>
  );
}
