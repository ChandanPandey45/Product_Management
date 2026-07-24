'use client';

import React from 'react';
import Link from 'next/link';
import { Package, Check, ShoppingBag, ArrowRight, Sparkles } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { PRODUCTS } from '@/data/productsData';

export function CorporateBundlesSection() {
  const { addToCart } = useCart();

  const BUNDLES = [
    {
      id: 'bndl-1',
      title: 'Startup Office Pantry Pack',
      description: 'Ideal for 15-30 employee breakrooms. Includes Nescafe Gold, Masala Chai bags, Biscuits, and Rolled Oats.',
      price: 2499,
      originalPrice: 2999,
      discount: 16,
      itemNames: ['Dark Roast Coffee Beans 1kg', 'Masala Chai Tea Bags (250)', 'Conference Biscuit Tin 1kg', 'Organic Rolled Oats 1kg'],
      image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800&auto=format&fit=crop',
    },
    {
      id: 'bndl-2',
      title: 'Executive Stationery & Desk Kit',
      description: 'Complete onboarding desk kit for new hires. Includes Gel Pens, A5 Leather Notebook, Sticky Notes & File Binders.',
      price: 1899,
      originalPrice: 2299,
      discount: 17,
      itemNames: ['Executive Gel Pens 20-Pack', 'A5 Hardcover Leather Notebook', 'Sticky Notes 12 Pads', 'Lever Arch Ring Binders (10)'],
      image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=800&auto=format&fit=crop',
    },
    {
      id: 'bndl-3',
      title: 'Hygiene & Sanitization Suite',
      description: 'Monthly office cleaning bundle. Includes 5L Sanitizer, 2-Ply Facial Tissues, Hand Wash & Garbage Bags.',
      price: 2299,
      originalPrice: 2799,
      discount: 18,
      itemNames: ['70% Alcohol Sanitizer 5L', 'Facial Tissues (6 Boxes)', 'Antimicrobial Hand Wash 5L', 'Heavy Duty Garbage Bags (100)'],
      image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=800&auto=format&fit=crop',
    },
  ];

  const handleAddBundle = (bundle: typeof BUNDLES[0]) => {
    const matchedProd = PRODUCTS.find((p) => p.name.includes(bundle.itemNames[0])) || PRODUCTS[0];
    addToCart(matchedProd, 1);
  };

  return (
    <section className="py-16 bg-slate-50 dark:bg-slate-900/60 transition-colors">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Frequently Bought Together</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Pre-Configured Corporate Bundles
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              Save time with bundled workplace packs tailored for team pantries, new employee onboarding, and hygiene maintenance.
            </p>
          </div>

          <Link
            href="/rfq"
            className="text-xs font-bold text-tranzita-600 dark:text-tranzita-400 hover:underline flex items-center gap-1"
          >
            <span>Custom Bundle RFQ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Bundle Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {BUNDLES.map((bundle) => (
            <div
              key={bundle.id}
              className="bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
            >
              {/* Image */}
              <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                <img
                  src={bundle.image}
                  alt={bundle.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 right-3 bg-emerald-600 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow">
                  Save {bundle.discount}%
                </span>
              </div>

              {/* Body */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-1">
                    {bundle.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                    {bundle.description}
                  </p>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-700">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Included Line Items:
                    </span>
                    {bundle.itemNames.map((item, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Price & Add */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900 dark:text-white">
                        ₹{bundle.price.toLocaleString()}
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        ₹{bundle.originalPrice}
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-600 font-bold">Includes 18% GST</span>
                  </div>

                  <button
                    onClick={() => handleAddBundle(bundle)}
                    className="px-4 py-2.5 bg-tranzita-600 hover:bg-tranzita-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add Bundle</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
