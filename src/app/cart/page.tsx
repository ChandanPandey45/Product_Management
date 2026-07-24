'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Sparkles,
  Percent,
  FileText,
  ShieldCheck
} from 'lucide-react';

export default function CartPage() {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    tierDiscount,
    couponDiscount,
    coupon,
    applyCoupon,
    removeCoupon,
    gstTax,
    shippingFee,
    total,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ success: boolean; text: string } | null>(null);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponMsg({ success: res.success, text: res.message });
    if (res.success) setCouponInput('');
  };

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Shopping Cart ({cart.reduce((a, b) => a + b.quantity, 0)} Items)
            </h1>
            <p className="text-xs text-slate-500 mt-1">Review your line items before checkout</p>
          </div>

          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs font-semibold text-rose-500 hover:underline"
            >
              Clear Cart
            </button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-16 text-center border border-slate-200 dark:border-slate-800 space-y-4">
            <ShoppingBag className="w-16 h-16 text-slate-300 mx-auto" />
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">
              Your cart is currently empty
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Explore 100+ office supplies, breakfast snacks, stationery, and electronics.
            </p>
            <Link
              href="/products"
              className="inline-block px-6 py-3 bg-tranzita-600 text-white rounded-xl font-bold text-xs shadow-lg"
            >
              Explore Products Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Items Table (8 cols) */}
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800">
                {cart.map((item) => {
                  const effectivePrice = item.product.price * (1 - item.product.discountPercent / 100);
                  return (
                    <div key={item.product.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-4 items-center">
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-20 h-20 object-cover rounded-2xl bg-slate-100 border border-slate-200 dark:border-slate-800"
                      />

                      <div className="flex-1 space-y-1 text-center sm:text-left">
                        <span className="text-[10px] font-bold text-tranzita-600 uppercase font-mono">
                          SKU: {item.product.sku}
                        </span>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                          {item.product.name}
                        </h4>
                        <p className="text-xs text-slate-500">{item.product.brand} • {item.product.categoryName}</p>
                      </div>

                      {/* Quantity & Unit Price */}
                      <div className="flex items-center gap-6">
                        <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                          <button
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                            className="p-1 text-slate-600 dark:text-slate-300"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 font-bold text-xs text-slate-900 dark:text-white">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                            className="p-1 text-slate-600 dark:text-slate-300"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[100px]">
                          <span className="font-black text-sm text-slate-900 dark:text-white">
                            ₹{Math.round(effectivePrice * item.quantity).toLocaleString()}
                          </span>
                          <p className="text-[10px] text-slate-400">₹{Math.round(effectivePrice)} each</p>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-slate-400 hover:text-rose-500 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Perks Banner */}
              <div className="bg-tranzita-50/60 dark:bg-slate-900/60 p-4 rounded-2xl border border-tranzita-200 dark:border-slate-800 flex items-center justify-between text-xs text-tranzita-700 dark:text-tranzita-300">
                <span className="flex items-center gap-2 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  All orders include B2B GSTIN tax invoice & scheduled dispatch.
                </span>
                <Link href="/rfq" className="font-bold underline">Need PO Credit?</Link>
              </div>
            </div>

            {/* Right Order Summary (4 cols) */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base pb-3 border-b border-slate-100 dark:border-slate-800">
                  Order Summary
                </h3>

                {/* Coupon Form */}
                <div>
                  {coupon ? (
                    <div className="flex items-center justify-between p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs">
                      <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                        <Percent className="w-3.5 h-3.5" /> Coupon ({coupon.code}) Active
                      </span>
                      <button onClick={removeCoupon} className="text-rose-600 font-bold hover:underline">
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleApply} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Coupon Code (BULK20)"
                        className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl uppercase focus:outline-none"
                      />
                      <button type="submit" className="px-3 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold">
                        Apply
                      </button>
                    </form>
                  )}
                  {couponMsg && (
                    <p className={`text-[10px] mt-1 font-semibold ${couponMsg.success ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {couponMsg.text}
                    </p>
                  )}
                </div>

                {/* Costs Breakdown */}
                <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900 dark:text-white">₹{subtotal.toLocaleString()}</span>
                  </div>

                  {tierDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Bulk Tier Savings</span>
                      <span>-₹{Math.round(tierDiscount).toLocaleString()}</span>
                    </div>
                  )}

                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Coupon Savings</span>
                      <span>-₹{Math.round(couponDiscount).toLocaleString()}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-400">
                    <span>Estimated 18% GST Tax</span>
                    <span>+₹{gstTax.toLocaleString()}</span>
                  </div>

                  <div className="flex justify-between text-slate-400">
                    <span>Shipping Charge</span>
                    <span>{shippingFee === 0 ? <b className="text-emerald-600">FREE</b> : `₹${shippingFee}`}</span>
                  </div>

                  <div className="flex justify-between text-base font-black text-slate-900 dark:text-white pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span>Total Payable</span>
                    <span className="text-tranzita-600 dark:text-tranzita-400">₹{total.toLocaleString()}</span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="block w-full py-3.5 bg-tranzita-600 hover:bg-tranzita-700 text-white font-bold text-center rounded-2xl text-xs shadow-lg transition-transform hover:scale-[1.02]"
                >
                  Proceed to Checkout →
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
