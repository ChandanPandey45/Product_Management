'use client';

import React, { useState } from 'react';
import { FileText, Building2, Send, CheckCircle2, Upload, PhoneCall, Mail } from 'lucide-react';

export default function RFQPage() {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    companyName: '',
    gstNumber: '',
    contactName: '',
    email: '',
    phone: '',
    categories: [] as string[],
    monthlyBudget: '₹50,000 - ₹2,000,000',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="py-12 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tranzita-100 dark:bg-tranzita-950 text-tranzita-600 dark:text-tranzita-400 text-xs font-bold uppercase tracking-wider">
            <FileText className="w-3.5 h-3.5" />
            <span>Corporate RFQ Portal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Request For Quotation (RFQ)
          </h1>
          <p className="text-xs text-slate-500">
            Submit your office supply requirements to receive a customized volume discount quotation with Net 30 terms within 2 business hours.
          </p>
        </div>

        {submitted ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800 shadow-lg space-y-4 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              RFQ Submitted Successfully!
            </h3>
            <p className="text-xs text-slate-500">
              Quotation Reference: <b className="font-mono text-tranzita-600">RFQ-2026-90412</b>
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Our Senior Procurement Account Manager will email the itemized pricing sheet and GST invoice contract to your work email.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="px-6 py-2.5 bg-tranzita-600 text-white font-bold rounded-xl text-xs shadow"
            >
              Submit Another RFQ
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-3xl p-6 lg:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Company Legal Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Systems Pvt Ltd"
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">GSTIN Tax Registration *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 07AAAAA0000A1Z5"
                  value={formData.gstNumber}
                  onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl uppercase focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Procurement Contact Person *</label>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={formData.contactName}
                  onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">Corporate Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="procurement@company.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                />
              </div>
            </div>

            {/* Procurement Details */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
              <label className="block text-slate-700 dark:text-slate-300 font-bold">Requirements / Product Specs / Quantities</label>
              <textarea
                rows={4}
                required
                placeholder="List the required items, brands, quantities or SKUs (e.g. 50 Cartons NESCAFÉ, 20 Reams A4 Paper, 10 Ergonomic Chairs)..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
              />
            </div>

            {/* File Upload Field */}
            <div className="p-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl text-center space-y-1 text-xs">
              <Upload className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="font-bold text-slate-700 dark:text-slate-200">Upload RFQ Excel Sheet or PDF (Optional)</p>
              <p className="text-[10px] text-slate-400">Accepted formats: .xlsx, .csv, .pdf (Max 10MB)</p>
              <input type="file" className="hidden" id="rfq-file" />
              <label htmlFor="rfq-file" className="inline-block mt-1 px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg font-semibold cursor-pointer">
                Browse File
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-tranzita-600 hover:bg-tranzita-700 text-white font-extrabold text-center rounded-2xl text-xs shadow-xl transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Submit Request For Quotation</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
