'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { ShoppingBag, Trash2, Plus, Minus, ArrowRight, Percent, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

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
  const [confirmClear, setConfirmClear] = useState(false);

  const itemCount = cart.reduce((a, b) => a + b.quantity, 0);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    const res = applyCoupon(couponInput);
    setCouponMsg({ success: res.success, text: res.message });
    if (res.success) {
      toast.success(res.message);
      setCouponInput('');
    }
  };

  const stepBtn =
    'p-2 text-muted-foreground hover:text-foreground rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="py-8 sm:py-10 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <div className="flex justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Shopping Cart <span className="text-muted-foreground font-bold">({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-1 font-medium">Review your line items before checkout</p>
          </div>

          {cart.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)} className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1">
              <Trash2 className="w-3.5 h-3.5" /> Clear Cart
            </Button>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="bg-card rounded-2xl p-12 sm:p-16 text-center border border-border space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-foreground">Your cart is currently empty</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Explore 100+ office supplies, breakfast snacks, stationery, and electronics.
            </p>
            <Button asChild>
              <Link href="/products">Explore Products Catalog</Link>
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-card rounded-2xl p-4 sm:p-6 border border-border shadow-sm divide-y divide-border">
                {cart.map((item) => {
                  const effectivePrice = item.product.price * (1 - item.product.discountPercent / 100);
                  return (
                    <div key={item.product.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-4 sm:items-center">
                      <div className="flex gap-4 flex-1 min-w-0">
                        <img
                          src={item.product.images[0]}
                          alt={item.product.name}
                          className="w-20 h-20 object-cover rounded-xl bg-muted border border-border flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <span className="text-[10px] font-bold text-primary uppercase font-mono">SKU: {item.product.sku}</span>
                          <Link href={`/product/${item.product.id}`} className="block font-bold text-sm text-foreground hover:text-primary transition-colors">
                            {item.product.name}
                          </Link>
                          <p className="text-xs text-muted-foreground">{item.product.brand} • {item.product.categoryName}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6">
                        <div className="flex items-center border border-input rounded-xl bg-background p-0.5">
                          <button type="button" aria-label={`Decrease quantity of ${item.product.name}`} onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className={stepBtn}>
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 font-bold text-xs text-foreground min-w-[2rem] text-center" aria-live="polite">{item.quantity}</span>
                          <button type="button" aria-label={`Increase quantity of ${item.product.name}`} onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className={stepBtn}>
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[88px]">
                          <span className="font-black text-sm text-foreground">₹{Math.round(effectivePrice * item.quantity).toLocaleString('en-IN')}</span>
                          <p className="text-[10px] text-muted-foreground">₹{Math.round(effectivePrice)} each</p>
                        </div>

                        <button
                          type="button"
                          aria-label={`Remove ${item.product.name}`}
                          onClick={() => {
                            removeFromCart(item.product.id);
                            toast(`${item.product.name} removed`);
                          }}
                          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-primary/5 p-4 rounded-2xl border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-foreground">
                <span className="flex items-center gap-2 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  All orders include B2B GSTIN tax invoice & scheduled dispatch.
                </span>
                <Link href="/rfq" className="font-bold text-primary hover:underline">Need PO Credit?</Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="bg-card rounded-2xl p-5 sm:p-6 border border-border shadow-sm space-y-4 lg:sticky lg:top-24">
                <h2 className="font-extrabold text-foreground text-base pb-3 border-b border-border">Order Summary</h2>

                <div>
                  {coupon ? (
                    <div className="flex items-center justify-between p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Percent className="w-3.5 h-3.5" /> Coupon ({coupon.code}) Active
                      </span>
                      <button type="button" onClick={removeCoupon} className="text-destructive font-bold hover:underline">Remove</button>
                    </div>
                  ) : (
                    <form onSubmit={handleApply} className="flex gap-2">
                      <Input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Coupon code (BULK20)"
                        aria-label="Coupon code"
                        className="flex-1 uppercase text-xs"
                      />
                      <Button type="submit" variant="secondary">Apply</Button>
                    </form>
                  )}
                  {couponMsg && (
                    <p role="status" className={`text-[11px] mt-1.5 font-semibold ${couponMsg.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                      {couponMsg.text}
                    </p>
                  )}
                </div>

                <div className="space-y-2 text-xs text-muted-foreground pt-3 border-t border-border">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-foreground">₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>
                  {tierDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>Bulk Tier Savings</span>
                      <span>-₹{Math.round(tierDiscount).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>Coupon Savings</span>
                      <span>-₹{Math.round(couponDiscount).toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Estimated 18% GST</span>
                    <span>+₹{gstTax.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{shippingFee === 0 ? <b className="text-emerald-600 dark:text-emerald-400">FREE</b> : `₹${shippingFee}`}</span>
                  </div>
                  <div className="flex justify-between text-base font-black text-foreground pt-3 border-t border-border">
                    <span>Total Payable</span>
                    <span className="text-primary">₹{total.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <Button asChild size="lg" className="w-full gap-2">
                  <Link href="/checkout">
                    Proceed to Checkout <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        description={`This will remove all ${itemCount} items from your cart.`}
        confirmLabel="Clear Cart"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearCart();
          setConfirmClear(false);
          toast('Cart cleared');
        }}
      />
    </div>
  );
}
