'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { CreditCard, Building2, ShieldCheck, QrCode, ArrowRight, ShoppingBag, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

type PaymentMethod = 'upi' | 'card' | 'net30' | 'netbanking' | 'cod';

const PAYMENT_OPTIONS: { key: PaymentMethod; title: string; desc: string; Icon: typeof QrCode; color: string }[] = [
  { key: 'upi', title: 'Instant UPI / QR Code', desc: 'Google Pay, PhonePe, Paytm, BHIM', Icon: QrCode, color: 'text-emerald-500' },
  { key: 'net30', title: 'Corporate Net 30 Credit Line', desc: 'Pay via PO Invoice within 30 days', Icon: Building2, color: 'text-primary' },
  { key: 'card', title: 'Corporate Credit & Debit Card', desc: 'Visa, Mastercard, RuPay, Amex', Icon: CreditCard, color: 'text-indigo-500' },
  { key: 'netbanking', title: 'Net Banking', desc: 'HDFC, ICICI, SBI, Axis Bank', Icon: ShieldCheck, color: 'text-amber-500' },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, clearCart, total, subtotal, gstTax, shippingFee } = useCart();
  const { user } = useAuth();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    companyName: user?.companyName || 'Acme Global Corp',
    gstNumber: user?.gstNumber || '07AAAAA0000A1Z5',
    contactPerson: user?.name || 'Vikram Mehta',
    email: user?.email || 'procurement@acmeglobal.com',
    phone: user?.phone || '+91 9876543210',
    poNumber: 'PO-2026-8891',
    address: 'Building 4B, DLF Cyber City, Phase 3',
    city: 'Gurugram',
    state: 'Haryana',
    pincode: '122002',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      clearCart();
      setIsSubmitting(false);
      toast.success('Order placed successfully');
      router.push('/track-order?orderId=TRZ-994821');
    }, 1500);
  };

  if (cart.length === 0) {
    return (
      <div className="py-16 px-4 min-h-screen bg-background">
        <div className="max-w-md mx-auto bg-card rounded-2xl border border-border p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-foreground">No items in cart for checkout</h2>
          <p className="text-xs text-muted-foreground">Add a few products to your cart to place an order.</p>
          <Button onClick={() => router.push('/products')}>Return to Catalogue</Button>
        </div>
      </div>
    );
  }

  const card = 'bg-card rounded-2xl p-5 sm:p-6 border border-border shadow-sm space-y-4';
  const label = 'block text-xs text-muted-foreground font-semibold mb-1.5';

  return (
    <div className="py-8 sm:py-10 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">Secure B2B Corporate Checkout</h1>
          <p className="text-xs text-muted-foreground mt-1 font-medium">Instant GST Tax Invoice & PO Generation</p>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <section className={card}>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-primary" />
                  <h2 className="font-bold text-foreground text-base">Corporate Billing & GST Details</h2>
                </div>
                <Badge variant="info" className="hidden sm:inline-flex">GST Invoice Enabled</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="companyName" className={label}>Company Legal Name</label>
                  <Input id="companyName" name="companyName" required value={formData.companyName} onChange={handleChange} autoComplete="organization" />
                </div>
                <div>
                  <label htmlFor="gstNumber" className={label}>GSTIN Tax Number</label>
                  <Input id="gstNumber" name="gstNumber" required value={formData.gstNumber} onChange={handleChange} className="uppercase" />
                </div>
                <div>
                  <label htmlFor="contactPerson" className={label}>Contact Person Name</label>
                  <Input id="contactPerson" name="contactPerson" required value={formData.contactPerson} onChange={handleChange} autoComplete="name" />
                </div>
                <div>
                  <label htmlFor="poNumber" className={label}>Purchase Order (PO) No. (Optional)</label>
                  <Input id="poNumber" name="poNumber" value={formData.poNumber} onChange={handleChange} />
                </div>
                <div>
                  <label htmlFor="email" className={label}>Work Email Address</label>
                  <Input id="email" type="email" name="email" required value={formData.email} onChange={handleChange} autoComplete="email" />
                </div>
                <div>
                  <label htmlFor="phone" className={label}>Phone Number</label>
                  <Input id="phone" type="tel" name="phone" required value={formData.phone} onChange={handleChange} autoComplete="tel" />
                </div>
              </div>

              <div className="pt-4 border-t border-border space-y-3">
                <h3 className="font-bold text-foreground text-xs uppercase tracking-wider">Office Shipping Address</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-3">
                    <Input name="address" required value={formData.address} onChange={handleChange} placeholder="Street Address / Floor / Tech Park" aria-label="Street address" autoComplete="street-address" />
                  </div>
                  <Input name="city" required value={formData.city} onChange={handleChange} placeholder="City" aria-label="City" />
                  <Input name="state" required value={formData.state} onChange={handleChange} placeholder="State" aria-label="State" />
                  <Input name="pincode" required value={formData.pincode} onChange={handleChange} placeholder="Pincode" aria-label="Pincode" inputMode="numeric" />
                </div>
              </div>
            </section>

            <section className={card}>
              <h2 id="payment-heading" className="font-bold text-foreground text-base border-b border-border pb-3">Select Payment Mode</h2>

              <div role="radiogroup" aria-labelledby="payment-heading" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAYMENT_OPTIONS.map(({ key, title, desc, Icon, color }) => {
                  const active = paymentMethod === key;
                  return (
                    <label
                      key={key}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all block focus-within:ring-2 focus-within:ring-ring ${
                        active ? 'border-primary bg-primary/5 shadow-sm' : 'border-border hover:border-primary/40 hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Icon className={`w-5 h-5 ${color}`} />
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={key}
                          checked={active}
                          onChange={() => setPaymentMethod(key)}
                          className="w-4 h-4 accent-primary"
                        />
                      </div>
                      <h4 className="font-bold text-sm text-foreground">{title}</h4>
                      <p className="text-[11px] text-muted-foreground">{desc}</p>
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="lg:col-span-5">
            <div className={`${card} lg:sticky lg:top-24`}>
              <h2 className="font-extrabold text-foreground text-base pb-3 border-b border-border">Order Line Items ({cart.length})</h2>

              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex justify-between items-center gap-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={item.product.images[0]} alt={item.product.name} className="w-10 h-10 object-cover rounded-lg border border-border bg-muted flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-foreground line-clamp-1">{item.product.name}</p>
                        <p className="text-[10px] text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-bold text-foreground flex-shrink-0">
                      ₹{Math.round(item.product.price * (1 - item.product.discountPercent / 100) * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-xs text-muted-foreground pt-3 border-t border-border">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span className="text-foreground font-semibold">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST 18% Tax</span>
                  <span>+₹{gstTax.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>{shippingFee === 0 ? <b className="text-emerald-600 dark:text-emerald-400">FREE</b> : `₹${shippingFee}`}</span>
                </div>
                <div className="flex justify-between text-lg font-black text-foreground pt-3 border-t border-border">
                  <span>Grand Total</span>
                  <span className="text-primary">₹{total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <Button type="submit" size="lg" disabled={isSubmitting} className="w-full gap-2 text-sm">
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Processing B2B Order...
                  </>
                ) : (
                  <>
                    <span>Confirm & Authorize (₹{total.toLocaleString('en-IN')})</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
              <p className="text-[11px] text-muted-foreground text-center flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Secure checkout with GST tax invoice
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
