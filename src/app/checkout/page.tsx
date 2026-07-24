'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import {
  CreditCard,
  Building2,
  CheckCircle2,
  ShieldCheck,
  QrCode,
  Truck,
  ArrowRight,
  Sparkles
} from 'lucide-react';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, clearCart, total, subtotal, gstTax, shippingFee } = useCart();
  const { user } = useAuth();

  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'net30' | 'netbanking' | 'cod'>('upi');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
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
      router.push('/track-order?orderId=TRZ-994821');
    }, 1500);
  };

  if (cart.length === 0) {
    return (
      <div className="py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">No items in cart for checkout</h2>
        <button onClick={() => router.push('/products')} className="px-4 py-2 bg-tranzita-600 text-white rounded-xl text-xs font-semibold">
          Return to Catalogue
        </button>
      </div>
    );
  }

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Secure B2B Corporate Checkout
          </h1>
          <p className="text-xs text-slate-500 mt-1">Instant GST Tax Invoice & PO Generation</p>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Checkout Details (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Company & GST Details */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-tranzita-600" />
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">
                    Corporate Billing & GST Details
                  </h3>
                </div>
                <span className="text-[10px] bg-tranzita-100 text-tranzita-700 font-bold px-2 py-0.5 rounded">
                  GST Invoice Enabled
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">Company Legal Name</label>
                  <input
                    type="text"
                    name="companyName"
                    required
                    value={formData.companyName}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">GSTIN Tax Number</label>
                  <input
                    type="text"
                    name="gstNumber"
                    required
                    value={formData.gstNumber}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">Contact Person Name</label>
                  <input
                    type="text"
                    name="contactPerson"
                    required
                    value={formData.contactPerson}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">Purchase Order (PO) No. (Optional)</label>
                  <input
                    type="text"
                    name="poNumber"
                    value={formData.poNumber}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">Work Email Address</label>
                  <input
                    type="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 dark:text-slate-400 font-semibold mb-1">Phone Number</label>
                  <input
                    type="text"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                  />
                </div>
              </div>

              {/* Shipping Address */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                  Office Shipping Address
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      name="address"
                      required
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="Street Address / Floor / Tech Park"
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      name="city"
                      required
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="City"
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      name="state"
                      required
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="State"
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      name="pincode"
                      required
                      value={formData.pincode}
                      onChange={handleChange}
                      placeholder="Pincode"
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 dark:text-white text-base border-b border-slate-100 dark:border-slate-800 pb-3">
                Select Payment Mode
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* UPI Option */}
                <div
                  onClick={() => setPaymentMethod('upi')}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'upi'
                      ? 'border-tranzita-600 bg-tranzita-50/50 dark:bg-slate-800 shadow'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <QrCode className="w-5 h-5 text-emerald-600" />
                    <input type="radio" checked={paymentMethod === 'upi'} readOnly />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Instant UPI / QR Code</h4>
                  <p className="text-[10px] text-slate-500">Google Pay, PhonePe, Paytm, BHIM</p>
                </div>

                {/* Net 30 Credit PO Option */}
                <div
                  onClick={() => setPaymentMethod('net30')}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'net30'
                      ? 'border-tranzita-600 bg-tranzita-50/50 dark:bg-slate-800 shadow'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Building2 className="w-5 h-5 text-tranzita-600" />
                    <input type="radio" checked={paymentMethod === 'net30'} readOnly />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Corporate Net 30 Credit Line</h4>
                  <p className="text-[10px] text-slate-500">Pay via PO Invoice within 30 days</p>
                </div>

                {/* Credit / Debit Card Option */}
                <div
                  onClick={() => setPaymentMethod('card')}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'card'
                      ? 'border-tranzita-600 bg-tranzita-50/50 dark:bg-slate-800 shadow'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <CreditCard className="w-5 h-5 text-indigo-600" />
                    <input type="radio" checked={paymentMethod === 'card'} readOnly />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Corporate Credit & Debit Card</h4>
                  <p className="text-[10px] text-slate-500">Visa, Mastercard, RuPay, Amex</p>
                </div>

                {/* Net Banking */}
                <div
                  onClick={() => setPaymentMethod('netbanking')}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'netbanking'
                      ? 'border-tranzita-600 bg-tranzita-50/50 dark:bg-slate-800 shadow'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <ShieldCheck className="w-5 h-5 text-amber-500" />
                    <input type="radio" checked={paymentMethod === 'netbanking'} readOnly />
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white">Net Banking</h4>
                  <p className="text-[10px] text-slate-500">HDFC, ICICI, SBI, Axis Bank</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Summary & Submit Order (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base pb-3 border-b border-slate-100 dark:border-slate-800">
                Order Line Items ({cart.length})
              </h3>

              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <img src={item.product.images[0]} alt="p" className="w-10 h-10 object-cover rounded-lg border" />
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{item.product.name}</p>
                        <p className="text-[10px] text-slate-400">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      ₹{Math.round(item.product.price * (1 - item.product.discountPercent / 100) * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span>₹{subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>GST 18% Tax</span>
                  <span>+₹{gstTax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Shipping</span>
                  <span>{shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}</span>
                </div>

                <div className="flex justify-between text-lg font-black text-slate-900 dark:text-white pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>Grand Total</span>
                  <span className="text-tranzita-600 dark:text-tranzita-400">₹{total.toLocaleString()}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-tranzita-600 hover:bg-tranzita-700 disabled:opacity-50 text-white font-extrabold text-center rounded-2xl text-xs shadow-xl transition-all flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <span>Processing B2B Order...</span>
                ) : (
                  <>
                    <span>Confirm & Authorize Order (₹{total.toLocaleString()})</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
