'use client';

import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, Globe, CheckCircle2 } from 'lucide-react';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="py-12 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
            Contact Tranzita Systems
          </h1>
          <p className="text-xs text-slate-500">Reach our B2B procurement specialists for bulk quotes or account setup.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-gradient-to-br from-corporate-navy to-tranzita-950 text-white rounded-3xl p-6 lg:p-8 space-y-6 shadow-xl">
            <h3 className="font-bold text-lg">Corporate Headquarters</h3>
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-tranzita-400" />
                <span>DLF Cyber City, Phase 3, Gurugram, India</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-tranzita-400" />
                <span>+91 98765 43210</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-tranzita-400" />
                <span>support@tranzita.com</span>
              </div>
              <div className="flex items-center gap-3">
                <Globe className="w-4 h-4 text-tranzita-400" />
                <a href="https://www.tranzita.com/" target="_blank" rel="noreferrer" className="text-tranzita-300 hover:underline">
                  www.tranzita.com
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl p-6 lg:p-8 border border-slate-200 dark:border-slate-800 shadow-sm">
            {submitted ? (
              <div className="text-center py-12 space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">Message Sent Successfully</h3>
                <p className="text-xs text-slate-500">Our support representative will reply to your inquiry within 2 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold mb-1">Your Full Name</label>
                  <input type="text" required className="w-full p-3 bg-slate-50 dark:bg-slate-800 border rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Work Email Address</label>
                  <input type="email" required className="w-full p-3 bg-slate-50 dark:bg-slate-800 border rounded-xl" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Message</label>
                  <textarea rows={4} required className="w-full p-3 bg-slate-50 dark:bg-slate-800 border rounded-xl" />
                </div>
                <button type="submit" className="w-full py-3 bg-tranzita-600 text-white font-bold rounded-xl flex items-center justify-center gap-1 shadow">
                  <Send className="w-4 h-4" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
