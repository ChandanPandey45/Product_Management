'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Truck, CheckCircle2, Clock, PackageCheck, FileText, ArrowLeft, Download } from 'lucide-react';

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrderId = searchParams.get('orderId') || 'TRZ-994821';

  const [orderInput, setOrderInput] = useState(initialOrderId);
  const [orderId, setOrderId] = useState(initialOrderId);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (orderInput.trim()) {
      setOrderId(orderInput.trim());
    }
  };

  const STAGES = [
    { label: 'Order Confirmed', date: 'Today, 10:30 AM', done: true },
    { label: 'PO & GST Invoice Verified', date: 'Today, 11:15 AM', done: true },
    { label: 'Packaged at Metro Warehouse', date: 'Today, 02:00 PM', done: true },
    { label: 'Out for Scheduled Dispatch', date: 'Expected Tomorrow, 09:00 AM', done: false },
    { label: 'Delivered to Office', date: 'Expected Tomorrow, 04:00 PM', done: false },
  ];

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Track Workplace Order Status
            </h1>
            <p className="text-xs text-slate-500 mt-1">Real-time express dispatch tracking for Tranzita B2B orders</p>
          </div>
          <Link href="/" className="text-xs font-bold text-tranzita-600 dark:text-tranzita-400 hover:underline flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Store
          </Link>
        </div>

        {/* Order Search Form */}
        <form onSubmit={handleTrack} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex gap-3">
          <input
            type="text"
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value)}
            placeholder="Enter Order ID (e.g. TRZ-994821)..."
            className="flex-1 px-4 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500 font-mono"
          />
          <button type="submit" className="px-6 py-2 bg-tranzita-600 text-white rounded-xl text-xs font-bold shadow">
            Track Order
          </button>
        </form>

        {/* Status Card */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 lg:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-tranzita-600">
                Order Tracking Reference
              </span>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                {orderId}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-extrabold flex items-center gap-1">
                <Truck className="w-3.5 h-3.5" /> In Transit (Express)
              </span>

              <button
                onClick={() => alert(`Downloading GST Invoice PDF for Order ${orderId}...`)}
                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> GST Invoice
              </button>
            </div>
          </div>

          {/* Timeline Visualizer */}
          <div className="space-y-6 pt-2">
            {STAGES.map((stage, idx) => (
              <div key={idx} className="flex items-start gap-4 relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow z-10 ${
                  stage.done
                    ? 'bg-tranzita-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                }`}>
                  {stage.done ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>

                <div className="flex-1 pt-1">
                  <h4 className={`font-bold text-sm ${stage.done ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>
                    {stage.label}
                  </h4>
                  <p className="text-xs text-slate-500">{stage.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading Order Tracker...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
