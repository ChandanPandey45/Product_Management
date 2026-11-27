'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  User,
  ShoppingBag,
  FileText,
  Heart,
  MapPin,
  LogOut,
  Download,
  HeartOff,
} from 'lucide-react';

type TabKey = 'orders' | 'invoices' | 'wishlist' | 'addresses' | 'profile';

function AccountContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabKey) || 'orders';

  const { user, logout, login } = useAuth();
  const { wishlist, addToCart } = useCart();
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  // Demo Orders
  const DEMO_ORDERS = [
    {
      id: 'TRZ-994821',
      date: 'July 24, 2026',
      total: 14850,
      status: 'IN TRANSIT',
      itemsCount: 4,
    },
    {
      id: 'TRZ-881204',
      date: 'June 18, 2026',
      total: 32400,
      status: 'DELIVERED',
      itemsCount: 12,
    },
  ];

  if (!user) {
    return (
      <div className="min-h-[70vh] bg-background flex items-center justify-center px-4 py-16">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
              <User className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Sign in to your Tranzita account</h2>
            <p className="text-xs text-muted-foreground">
              Access your B2B purchasing history, GST invoices, and saved addresses.
            </p>
            <Button
              onClick={() => login('procurement@tranzita.com', 'CORPORATE')}
              className="w-full"
            >
              Sign In with Corporate Account
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const NAV: { key: TabKey; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'orders', label: 'Order History', Icon: ShoppingBag },
    { key: 'invoices', label: 'GST Tax Invoices', Icon: FileText },
    { key: 'wishlist', label: `Wishlist (${wishlist.length})`, Icon: Heart },
    { key: 'addresses', label: 'Saved Addresses', Icon: MapPin },
  ];

  const statusVariant = (s: string) => (s === 'DELIVERED' ? 'success' : 'info');

  return (
    <div className="py-8 sm:py-10 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        {/* User Card Header */}
        <Card>
          <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 shrink-0 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-xl shadow-md shadow-primary/25">
                {user.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold text-foreground">{user.name}</h1>
                  <Badge variant="info">{user.role}</Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate">{user.email} • {user.companyName}</p>
                <p className="text-[10px] text-muted-foreground font-mono">GSTIN: {user.gstNumber}</p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </Button>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Navigation */}
          <nav
            aria-label="Account sections"
            className="lg:col-span-3 flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible bg-card p-3 rounded-2xl border border-border/80 shadow-sm h-fit"
          >
            {NAV.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                aria-current={activeTab === key ? 'page' : undefined}
                className={`shrink-0 lg:w-full text-left px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  activeTab === key
                    ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </nav>

          {/* Main Tab View */}
          <div className="lg:col-span-9">
            {activeTab === 'orders' && (
              <Card>
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <h3 className="font-extrabold text-foreground text-base">Corporate Orders</h3>
                  {DEMO_ORDERS.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No orders yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {DEMO_ORDERS.map((ord) => (
                        <div key={ord.id} className="p-4 bg-muted/40 rounded-2xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-primary">{ord.id}</span>
                              <Badge variant={statusVariant(ord.status)}>{ord.status}</Badge>
                            </div>
                            <p className="text-muted-foreground">{ord.date} • {ord.itemsCount} line items</p>
                          </div>
                          <div className="sm:text-right space-y-1">
                            <span className="font-black text-sm text-foreground">₹{ord.total.toLocaleString('en-IN')}</span>
                            <Link href={`/track-order?orderId=${ord.id}`} className="block text-[11px] font-bold text-primary hover:underline">
                              Track Status →
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'invoices' && (
              <Card>
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <h3 className="font-extrabold text-foreground text-base">Download GST Invoices</h3>
                  <div className="space-y-3">
                    {DEMO_ORDERS.map((ord) => (
                      <div key={ord.id} className="p-4 bg-muted/40 rounded-2xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-mono font-bold text-foreground">Tax Invoice #{ord.id}</span>
                          <p className="text-muted-foreground">GSTIN: {user.gstNumber}</p>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => toast.success(`Downloading official PDF GST Invoice for ${ord.id}...`)}
                          className="gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Download PDF
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === 'wishlist' && (
              <Card>
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <h3 className="font-extrabold text-foreground text-base">Saved Wishlist Items</h3>
                  {wishlist.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                      <HeartOff className="w-10 h-10 mx-auto text-muted-foreground/60" />
                      <p className="text-sm font-bold text-foreground">Your wishlist is empty</p>
                      <p className="text-xs text-muted-foreground">Save items while browsing to find them here.</p>
                      <Link href="/products" className="inline-block text-xs font-bold text-primary hover:underline">
                        Browse products →
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {wishlist.map((prod) => (
                        <div key={prod.id} className="p-3 bg-muted/40 rounded-2xl border border-border flex gap-3 items-center">
                          <img src={prod.images[0]} alt={prod.name} className="w-14 h-14 object-cover rounded-xl" />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-xs truncate text-foreground">{prod.name}</h4>
                            <span className="font-bold text-xs text-primary">₹{Math.round(prod.price * (1 - prod.discountPercent / 100))}</span>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => {
                              addToCart(prod, 1);
                              toast.success('Added to cart');
                            }}
                          >
                            Add
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'addresses' && (
              <Card>
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <h3 className="font-extrabold text-foreground text-base">Saved Addresses</h3>
                  <div className="py-10 text-center space-y-2">
                    <MapPin className="w-10 h-10 mx-auto text-muted-foreground/60" />
                    <p className="text-sm font-bold text-foreground">No saved addresses yet</p>
                    <p className="text-xs text-muted-foreground">Delivery addresses you save at checkout will appear here.</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-10 space-y-4" aria-busy="true" aria-label="Loading account">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
