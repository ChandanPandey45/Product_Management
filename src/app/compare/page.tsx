'use client';

import React from 'react';
import Link from 'next/link';
import { useCompare } from '@/context/CompareContext';
import { useCart } from '@/context/CartContext';
import { SlidersHorizontal, Trash2, ShoppingBag, ArrowLeft, Star, CheckCircle2 } from 'lucide-react';

export default function ComparePage() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();

  if (compareList.length === 0) {
    return (
      <div className="py-20 text-center space-y-4 min-h-screen bg-slate-50 dark:bg-slate-950">
        <SlidersHorizontal className="w-16 h-16 text-slate-300 mx-auto" />
        <h2 className="text-2xl font-extrabold text-slate-800 dark:text-slate-200">No products added for comparison</h2>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Add up to 4 products from the catalogue to compare pricing, specs, and bulk deals.
        </p>
        <Link href="/products" className="inline-block px-6 py-3 bg-tranzita-600 text-white rounded-xl text-xs font-bold shadow">
          Explore Products Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Product Comparison Matrix ({compareList.length}/4)
            </h1>
            <p className="text-xs text-slate-500 mt-1">Compare specifications, bulk discounts & stock availability</p>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={clearCompare} className="text-xs font-semibold text-rose-500 hover:underline">
              Clear Matrix
            </button>
            <Link href="/products" className="text-xs font-bold text-tranzita-600 dark:text-tranzita-400 hover:underline flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
            </Link>
          </div>
        </div>

        {/* Matrix Grid */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="p-4 w-44 font-bold text-slate-400 uppercase">Product Details</th>
                {compareList.map((prod) => (
                  <th key={prod.id} className="p-4 min-w-[220px] text-center align-top">
                    <div className="relative space-y-2">
                      <button
                        onClick={() => removeFromCompare(prod.id)}
                        className="absolute -top-2 -right-2 p-1 text-slate-400 hover:text-rose-500 bg-slate-100 dark:bg-slate-800 rounded-full"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <img src={prod.images[0]} alt={prod.name} className="w-24 h-24 object-cover rounded-2xl mx-auto border" />
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2">{prod.name}</h4>
                      <p className="text-[10px] text-tranzita-600 font-bold">{prod.brand}</p>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {/* Price Row */}
              <tr>
                <td className="p-4 font-bold text-slate-500">Unit Price</td>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center font-black text-sm text-slate-900 dark:text-white">
                    ₹{Math.round(p.price * (1 - p.discountPercent / 100)).toLocaleString()}
                  </td>
                ))}
              </tr>

              {/* Stock Status */}
              <tr>
                <td className="p-4 font-bold text-slate-500">Stock Availability</td>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center text-emerald-600 font-bold">
                    <CheckCircle2 className="w-4 h-4 inline mr-1" /> {p.stock} Units
                  </td>
                ))}
              </tr>

              {/* Rating */}
              <tr>
                <td className="p-4 font-bold text-slate-500">User Rating</td>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center font-bold text-amber-500">
                    ★ {p.rating} ({p.reviewCount})
                  </td>
                ))}
              </tr>

              {/* Action Button */}
              <tr>
                <td className="p-4 font-bold text-slate-500">Action</td>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center">
                    <button
                      onClick={() => addToCart(p, 1)}
                      className="px-4 py-2 bg-tranzita-600 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1 shadow"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> Add
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
