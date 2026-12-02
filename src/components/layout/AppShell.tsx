'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { KhataProvider } from '@/context/KhataContext';
import { CartProvider } from '@/context/CartContext';
import { CompareProvider } from '@/context/CompareContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, authLoading } = useAuth();
  useEffect(() => {
    if (pathname !== '/login' && !authLoading && !user) window.location.replace('/login');
  }, [pathname, authLoading, user]);

  if (pathname === '/login') return <main>{children}</main>;
  if (!user) {
    return <main className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">Checking sign-in…</main>;
  }
  return (
    <KhataProvider>
      <CartProvider>
        <CompareProvider>
          <div className="flex flex-col min-h-screen">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </CompareProvider>
      </CartProvider>
    </KhataProvider>
  );
}
