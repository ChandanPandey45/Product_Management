'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Sparkles, Percent } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/context/CartContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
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

  const itemCount = cart.reduce((a, b) => a + b.quantity, 0);
  const FREE_SHIPPING_AT = 1000;
  const progress = Math.min(100, Math.round((total / FREE_SHIPPING_AT) * 100));

  const handleApplyCoupon = (e: React.FormEvent) => {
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
    'p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <DialogPrimitive.Root open={isCartOpen} onOpenChange={setIsCartOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-fade-in" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-card text-card-foreground shadow-2xl flex flex-col border-l border-border focus:outline-none data-[state=open]:animate-slide-right"
        >
          <div className="p-4 border-b border-border flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shadow-primary/25">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <DialogPrimitive.Title className="font-extrabold text-foreground text-sm">
                  Shopping Cart ({itemCount})
                </DialogPrimitive.Title>
                <p className="text-[10px] text-muted-foreground">Corporate & B2B tax invoicing ready</p>
              </div>
            </div>
            <DialogPrimitive.Close className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <X className="w-5 h-5" />
              <span className="sr-only">Close cart</span>
            </DialogPrimitive.Close>
          </div>

          {cart.length > 0 && (
            <div className="bg-primary/5 px-4 py-3 text-xs border-b border-border space-y-2">
              {total > FREE_SHIPPING_AT ? (
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> You unlocked Free Delivery!
                </p>
              ) : (
                <p className="text-muted-foreground">
                  Add <b className="text-foreground">₹{Math.max(0, FREE_SHIPPING_AT - total).toLocaleString('en-IN')}</b> more for{' '}
                  <b className="text-foreground">Free Corporate Express Delivery</b>.
                </p>
              )}
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label="Progress to free delivery"
                className="h-1.5 rounded-full bg-muted overflow-hidden"
              >
                <div className="h-full bg-primary rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4">
            {cart.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-muted text-muted-foreground mx-auto flex items-center justify-center">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h4 className="font-bold text-foreground text-sm">Your cart is currently empty</h4>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Explore 100+ office supplies, pantry snacks, stationery, and electronics.
                </p>
                <Button asChild size="sm">
                  <Link href="/products" onClick={() => setIsCartOpen(false)}>Start Shopping</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {cart.map((item) => {
                  const effectivePrice = item.product.price * (1 - item.product.discountPercent / 100);
                  return (
                    <li key={item.product.id} className="py-4 first:pt-0 flex gap-3">
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-16 h-16 object-cover rounded-xl border border-border bg-muted flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <Link
                            href={`/product/${item.product.id}`}
                            onClick={() => setIsCartOpen(false)}
                            className="text-xs font-bold text-foreground line-clamp-2 hover:text-primary transition-colors"
                          >
                            {item.product.name}
                          </Link>
                          <button
                            type="button"
                            aria-label={`Remove ${item.product.name}`}
                            onClick={() => removeFromCart(item.product.id)}
                            className="text-muted-foreground hover:text-destructive p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[10px] text-muted-foreground font-mono mt-0.5">SKU: {item.product.sku}</p>

                        <div className="flex justify-between items-center mt-2">
                          <div className="flex items-center border border-input rounded-lg overflow-hidden bg-background">
                            <button type="button" aria-label="Decrease quantity" onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className={stepBtn}>
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-foreground" aria-live="polite">{item.quantity}</span>
                            <button type="button" aria-label="Increase quantity" onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className={stepBtn}>
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-black text-xs text-primary">
                            ₹{Math.round(effectivePrice * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {cart.length > 0 && (
            <div className="p-4 bg-muted/40 border-t border-border space-y-3">
              <div>
                {coupon ? (
                  <div className="flex items-center justify-between p-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <Percent className="w-3.5 h-3.5" /> Coupon ({coupon.code}) applied
                    </span>
                    <button type="button" onClick={removeCoupon} className="text-xs text-destructive font-bold hover:underline">
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <Input
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code (e.g. BULK20)"
                      aria-label="Coupon code"
                      className="h-9 flex-1 text-xs uppercase"
                    />
                    <Button type="submit" size="sm" variant="secondary" className="h-9">Apply</Button>
                  </form>
                )}
                {couponMsg && (
                  <p role="status" className={`text-[11px] mt-1 font-semibold ${couponMsg.success ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                    {couponMsg.text}
                  </p>
                )}
              </div>

              <div className="space-y-1 text-xs text-muted-foreground pt-2 border-t border-border">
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
                    <span>Coupon Discount</span>
                    <span>-₹{Math.round(couponDiscount).toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Estimated GST (18%)</span>
                  <span>+₹{gstTax.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping Fee</span>
                  <span>{shippingFee === 0 ? <b className="text-emerald-600 dark:text-emerald-400">FREE</b> : `₹${shippingFee}`}</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-foreground pt-2 border-t border-border">
                  <span>Total Amount</span>
                  <span className="text-primary">₹{total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button asChild variant="outline">
                  <Link href="/cart" onClick={() => setIsCartOpen(false)}>View Full Cart</Link>
                </Button>
                <Button asChild className="gap-1">
                  <Link href="/checkout" onClick={() => setIsCartOpen(false)}>
                    Checkout <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
