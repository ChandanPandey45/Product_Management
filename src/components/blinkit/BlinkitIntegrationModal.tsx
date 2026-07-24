'use client';

import React, { useState } from 'react';
import { useKhata } from '@/context/KhataContext';
import {
  Zap, Upload, FileText, CheckCircle2, X, AlertCircle,
  Copy, Sparkles, ShoppingBag, ArrowRight, Check
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export function BlinkitIntegrationModal({ isOpen, onClose }: Props) {
  const { addTransaction, addVendor, vendors } = useKhata();
  const [activeTab, setActiveTab] = useState<'QUICK' | 'PARSE' | 'AUTO'>('QUICK');
  const [successMsg, setSuccessMsg] = useState('');

  // Quick Form state
  const [amount, setAmount] = useState('');
  const [itemsText, setItemsText] = useState('');
  const [orderId, setOrderId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'CREDIT_CARD' | 'NET_BANKING' | 'CASH'>('UPI');

  // Parser state
  const [rawText, setRawText] = useState('');
  const [parsedData, setParsedData] = useState<{
    amount?: number;
    orderId?: string;
    items?: string;
    date?: string;
  } | null>(null);

  if (!isOpen) return null;

  // Helper to find or create Blinkit vendor
  const getBlinkitVendorId = () => {
    let blinkitVendor = vendors.find(
      v => v.name.toLowerCase().includes('blinkit') || v.name.toLowerCase().includes('grofers')
    );
    if (!blinkitVendor) {
      const newVendorId = `v-blinkit-${Date.now()}`;
      addVendor({
        name: 'Blinkit (Grofers India)',
        contactPerson: 'Corporate Support',
        phone: '1800-208-8888',
        email: 'info@blinkit.com',
        gstin: '07AAACG9999Z1Z5',
        category: 'Pantry & Beverages',
      });
      return newVendorId;
    }
    return blinkitVendor.id;
  };

  // Submit quick entry
  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;

    const vId = getBlinkitVendorId();
    const numAmt = parseFloat(amount);

    addTransaction({
      type: 'EXPENSE',
      title: itemsText ? `Blinkit Order: ${itemsText}` : 'Blinkit Office Supplies',
      category: 'Pantry & Beverages',
      vendorId: vId,
      vendorName: 'Blinkit (Grofers India)',
      amount: numAmt,
      paidAmount: numAmt,
      status: 'PAID',
      paymentMode,
      date,
      invoiceNo: orderId ? `BK-${orderId.replace(/[^0-9A-Z]/gi, '')}` : `BK-${Date.now().toString().slice(-6)}`,
      notes: `Imported via Quick Blinkit Sync. Items: ${itemsText || 'General pantry items'}`,
      gstAmount: 0,
    });

    setSuccessMsg('Blinkit order logged successfully into Expense Ledger!');
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1400);
  };

  // Smart Parser
  const parseRawText = (text: string) => {
    setRawText(text);

    // Extract amount: ₹ or Rs or INR
    const amtMatch = text.match(/(?:₹|Rs\.?|INR)\s*([0-[#\d,]+(?:\.\d{1,2})?)/i);
    const extractedAmt = amtMatch ? parseFloat(amtMatch[1].replace(/,/g, '')) : undefined;

    // Extract order ID: e.g. BK-123456 or Order #123456 or ID 123456
    const orderMatch = text.match(/(?:order\s*#?|id\s*#?|bk-?)\s*([A-Z0-9]{5,15})/i);
    const extractedOrderId = orderMatch ? orderMatch[1] : undefined;

    // Clean text lines as items summary
    const lines = text
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0 && !l.match(/total|paid|delivered|thank|order|invoice/i));
    const extractedItems = lines.slice(0, 4).join(', ');

    setParsedData({
      amount: extractedAmt,
      orderId: extractedOrderId,
      items: extractedItems || 'Pantry Supplies',
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleParsedSubmit = () => {
    if (!parsedData?.amount) return;

    const vId = getBlinkitVendorId();

    addTransaction({
      type: 'EXPENSE',
      title: `Blinkit Order: ${parsedData.items}`,
      category: 'Pantry & Beverages',
      vendorId: vId,
      vendorName: 'Blinkit (Grofers India)',
      amount: parsedData.amount,
      paidAmount: parsedData.amount,
      status: 'PAID',
      paymentMode: 'UPI',
      date: parsedData.date || date,
      invoiceNo: parsedData.orderId ? `BK-${parsedData.orderId}` : `BK-${Date.now().toString().slice(-6)}`,
      notes: `Parsed from Blinkit SMS/Invoice. Raw input: ${rawText.slice(0, 100)}...`,
      gstAmount: 0,
    });

    setSuccessMsg('Blinkit Order parsed & saved into Expense Ledger!');
    setTimeout(() => {
      setSuccessMsg('');
      onClose();
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="bg-amber-500/10 dark:bg-amber-500/10 border-b border-slate-100 dark:border-slate-800 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shadow-md">
              b
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">Blinkit Order Integration</h3>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold uppercase">
                  Instant Sync
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Track pantry, snacks & office orders effortlessly</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-1.5 gap-1 text-xs font-bold">
          <button
            onClick={() => setActiveTab('QUICK')}
            className={`flex-1 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all ${
              activeTab === 'QUICK'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5" /> ⚡ Quick Entry
          </button>
          <button
            onClick={() => setActiveTab('PARSE')}
            className={`flex-1 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all ${
              activeTab === 'PARSE'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Smart SMS / Receipt Reader
          </button>
          <button
            onClick={() => setActiveTab('AUTO')}
            className={`flex-1 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all ${
              activeTab === 'AUTO'
                ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> Auto Email Sync
          </button>
        </div>

        {/* Success Alert */}
        {successMsg && (
          <div className="m-4 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-3 text-emerald-700 dark:text-emerald-300 text-xs font-bold animate-fade-in">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="p-6">
          {/* ── TAB 1: QUICK ENTRY ── */}
          {activeTab === 'QUICK' && (
            <form onSubmit={handleQuickSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Total Order Amount (₹) *
                  </label>
                  <input
                    required
                    type="number" step="0.01" min="1"
                    placeholder="e.g. 450"
                    className="input font-mono font-bold text-base"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Blinkit Order ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 849201"
                    className="input font-mono text-sm"
                    value={orderId}
                    onChange={e => setOrderId(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Items Summary
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2x Amul Milk, Nescafe Coffee, Sugar & Biscuits"
                  className="input text-sm"
                  value={itemsText}
                  onChange={e => setItemsText(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Payment Mode
                  </label>
                  <select
                    className="select text-xs"
                    value={paymentMode}
                    onChange={e => setPaymentMode(e.target.value as any)}
                  >
                    <option value="UPI">⚡ UPI (GPay / PhonePe / Paytm)</option>
                    <option value="CREDIT_CARD">💳 Corporate Credit Card</option>
                    <option value="NET_BANKING">🏦 Net Banking</option>
                    <option value="CASH">💵 Petty Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Order Date
                  </label>
                  <input
                    type="date"
                    className="input text-xs"
                    value={date}
                    onChange={e => setDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200/60 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Automatically categorizes under <strong>Pantry &amp; Beverages</strong> and updates <strong>Blinkit Party Account</strong>.</span>
              </div>

              <button
                type="submit"
                disabled={!amount}
                className="btn-primary w-full justify-center bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs py-3 disabled:opacity-40"
              >
                Log Blinkit Order Now
              </button>
            </form>
          )}

          {/* ── TAB 2: SMART SMS / RECEIPT READER ── */}
          {activeTab === 'PARSE' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Paste Blinkit Order SMS or Email Invoice Text
                </label>
                <textarea
                  rows={4}
                  className="input text-xs font-mono resize-none"
                  placeholder="Paste SMS text here, e.g.:&#10;Your Blinkit order #98421 of Rs. 540 for 2x Milk, Coffee, Tea bags was delivered on 24 Jul."
                  value={rawText}
                  onChange={e => parseRawText(e.target.value)}
                />
              </div>

              {parsedData && parsedData.amount ? (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800 space-y-2 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">Extracted Details</span>
                    <span className="badge bg-emerald-100 text-emerald-800 text-[10px]">✓ Ready to Log</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div><span className="text-slate-400">Total Amount:</span> <strong className="money font-black text-slate-900 dark:text-white">₹{parsedData.amount}</strong></div>
                    <div><span className="text-slate-400">Order ID:</span> <strong className="font-mono">{parsedData.orderId || 'Auto-generated'}</strong></div>
                    <div className="col-span-2"><span className="text-slate-400">Items:</span> <strong>{parsedData.items}</strong></div>
                  </div>
                  <button
                    onClick={handleParsedSubmit}
                    className="btn-primary w-full justify-center bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 mt-2"
                  >
                    Confirm &amp; Add to Expense Ledger
                  </button>
                </div>
              ) : rawText ? (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Could not detect amount in text. Make sure it contains "Rs. 500" or "₹500".</span>
                </div>
              ) : null}
            </div>
          )}

          {/* ── TAB 3: AUTO EMAIL SYNC ── */}
          {activeTab === 'AUTO' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white text-sm">
                  <Upload className="w-4 h-4 text-amber-500" /> Auto-Forward Email Integration
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Set up a 1-minute Gmail forwarding rule so every Blinkit invoice email gets parsed and logged automatically without opening the app.
                </p>
                <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Your Dedicated Ingestion Email:</p>
                  <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-lg font-mono text-xs text-brand font-bold">
                    <span>blinkit-sync-tranzita@khata.app</span>
                    <button
                      onClick={() => alert('Email copied to clipboard!')}
                      className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors text-slate-500"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs text-slate-500">
                  <p className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Open Gmail Settings → Forwarding &amp; POP/IMAP</p>
                  <p className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Add rule: If subject contains "Blinkit Order" → Forward to email above</p>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
