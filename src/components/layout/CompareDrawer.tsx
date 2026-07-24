'use client';

import React from 'react';
import Link from 'next/link';
import { X, SlidersHorizontal, ArrowRight, Trash2 } from 'lucide-react';
import { useCompare } from '@/context/CompareContext';

export function CompareDrawer() {
  const { compareList, removeFromCompare, clearCompare, isCompareOpen, setIsCompareOpen } = useCompare();

  if (!isCompareOpen || compareList.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t-2 border-tranzita-500 shadow-2xl p-4 transition-all animate-in slide-in-from-bottom duration-300">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-tranzita-600 text-white flex items-center justify-center font-bold">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">
              Product Comparison ({compareList.length}/4)
            </h4>
            <p className="text-xs text-slate-500">Compare specs, bulk pricing & stock levels</p>
          </div>
        </div>

        {/* Product Chips List */}
        <div className="flex items-center gap-3 overflow-x-auto py-1 max-w-full">
          {compareList.map((prod) => (
            <div
              key={prod.id}
              className="flex items-center gap-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl min-w-[200px]"
            >
              <img
                src={prod.images[0]}
                alt={prod.name}
                className="w-8 h-8 object-cover rounded-lg"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {prod.name}
                </p>
                <p className="text-[10px] text-tranzita-600 font-bold">
                  ₹{Math.round(prod.price * (1 - prod.discountPercent / 100))}
                </p>
              </div>
              <button
                onClick={() => removeFromCompare(prod.id)}
                className="text-slate-400 hover:text-rose-500 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={clearCompare}
            className="text-xs text-slate-500 hover:text-rose-500 font-medium px-2 py-1"
          >
            Clear All
          </button>
          <Link
            href="/compare"
            onClick={() => setIsCompareOpen(false)}
            className="px-4 py-2 bg-tranzita-600 hover:bg-tranzita-700 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-md"
          >
            <span>Compare Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            onClick={() => setIsCompareOpen(false)}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
