'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import {
  User,
  ShoppingBag,
  FileText,
  Heart,
  MapPin,
  LogOut,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Trash2
} from 'lucide-react';

function AccountContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as any) || 'orders';

  const { user, logout, login } = useAuth();
  const { wishlist, toggleWishlist, addToCart } = useCart();
  const [activeTab, setActiveTab] = useState<'orders' | 'invoices' | 'wishlist' | 'addresses' | 'profile'>(initialTab);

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
      <div className="py-20 text-center space-y-4 max-w-md mx-auto min-h-screen">
        <User className="w-16 h-16 text-slate-300 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">Sign in to your Tranzita account</h2>
        <p className="text-xs text-slate-500">Access your B2B purchasing history, GST invoices, and saved addresses.</p>
        <button
          onClick={() => login('procurement@tranzita.com', 'CORPORATE')}
          className="w-full py-3 bg-tranzita-600 text-white rounded-xl text-xs font-bold shadow"
        >
          Sign In with Corporate Account
        </button>
      </div>
    );
  }

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        {/* User Card Header */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-tranzita-600 text-white flex items-center justify-center font-extrabold text-xl shadow">
              {user.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">{user.name}</h1>
                <span className="bg-tranzita-100 text-tranzita-700 text-[10px] font-bold px-2 py-0.5 rounded">
                  {user.role}
                </span>
              </div>
              <p className="text-xs text-slate-500">{user.email} • {user.companyName}</p>
              <p className="text-[10px] text-slate-400 font-mono">GSTIN: {user.gstNumber}</p>
            </div>
          </div>

          <button
            onClick={logout}
            className="px-4 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-3 space-y-2 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm h-fit">
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 transition-colors ${
                activeTab === 'orders' ? 'bg-tranzita-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              <ShoppingBag className="w-4 h-4" /> Order History
            </button>
            <button
              onClick={() => setActiveTab('invoices')}
              className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 transition-colors ${
                activeTab === 'invoices' ? 'bg-tranzita-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-4 h-4" /> GST Tax Invoices
            </button>
            <button
              onClick={() => setActiveTab('wishlist')}
              className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 transition-colors ${
                activeTab === 'wishlist' ? 'bg-tranzita-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              <Heart className="w-4 h-4" /> Wishlist ({wishlist.length})
            </button>
            <button
              onClick={() => setActiveTab('addresses')}
              className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 transition-colors ${
                activeTab === 'addresses' ? 'bg-tranzita-600 text-white' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100'
              }`}
            >
              <MapPin className="w-4 h-4" /> Saved Addresses
            </button>
          </div>

          {/* Main Tab View */}
          <div className="lg:col-span-9 space-y-6">
            {activeTab === 'orders' && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Corporate Orders</h3>
                <div className="space-y-3">
                  {DEMO_ORDERS.map((ord) => (
                    <div key={ord.id} className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-mono font-bold text-tranzita-600">{ord.id}</span>
                        <p className="text-slate-500">{ord.date} • {ord.itemsCount} line items</p>
                      </div>
                      <div className="text-right space-y-1">
                        <span className="font-black text-sm text-slate-900 dark:text-white">₹{ord.total.toLocaleString()}</span>
                        <Link href={`/track-order?orderId=${ord.id}`} className="block text-[10px] font-bold text-tranzita-600 hover:underline">
                          Track Status →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'invoices' && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Download GST Invoices</h3>
                <div className="space-y-3">
                  {DEMO_ORDERS.map((ord) => (
                    <div key={ord.id} className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
                      <div>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">Tax Invoice #{ord.id}</span>
                        <p className="text-slate-500">GSTIN: {user.gstNumber}</p>
                      </div>
                      <button
                        onClick={() => alert(`Downloading official PDF GST Invoice for ${ord.id}...`)}
                        className="px-3 py-1.5 bg-tranzita-600 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow"
                      >
                        <Download className="w-3.5 h-3.5" /> Download PDF
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'wishlist' && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">Saved Wishlist Items</h3>
                {wishlist.length === 0 ? (
                  <p className="text-xs text-slate-500">No items saved in wishlist yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {wishlist.map((prod) => (
                      <div key={prod.id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border flex gap-3 items-center">
                        <img src={prod.images[0]} alt="p" className="w-14 h-14 object-cover rounded-xl" />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-bold text-xs truncate text-slate-900 dark:text-white">{prod.name}</h4>
                          <span className="font-bold text-xs text-tranzita-600">₹{Math.round(prod.price * (1 - prod.discountPercent / 100))}</span>
                        </div>
                        <button onClick={() => addToCart(prod, 1)} className="p-2 bg-tranzita-600 text-white rounded-xl text-xs font-bold">Add</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading Account...</div>}>
      <AccountContent />
    </Suspense>
  );
}
