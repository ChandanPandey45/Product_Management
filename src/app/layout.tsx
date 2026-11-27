import type { Metadata } from 'next';
import './globals.css';
import './chart-tokens.css';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { KhataProvider } from '@/context/KhataContext';
import { CartProvider } from '@/context/CartContext';
import { CompareProvider } from '@/context/CompareContext';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';

export const metadata: Metadata = {
  title: 'Tranzita Expenses | Office Expense & Vendor Ledger Tracker',
  description: 'Tranzita Systems Workplace Expense Tracker. Track office supply spending, pending vendor balances, category budgets, and 18% GST tax credits.',
  keywords: ['Tranzita Expenses', 'Office Expense Tracker', 'Vendor Ledger', 'Workplace Supplies', 'GST Tax Credit'],
  icons: { icon: '/logo-mark.svg' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body>
        <ThemeProvider>
          <AuthProvider>
            <KhataProvider>
              <CartProvider>
                <CompareProvider>
                  <Toaster position="top-right" richColors closeButton />
                  <div className="flex flex-col min-h-screen">
                    <Header />
                    <main className="flex-1">{children}</main>
                    <Footer />
                  </div>
                </CompareProvider>
              </CartProvider>
            </KhataProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
