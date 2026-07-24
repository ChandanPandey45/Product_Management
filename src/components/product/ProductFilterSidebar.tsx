'use client';

import React from 'react';
import { CATEGORIES } from '@/data/productsData';
import { RotateCcw, Filter, Check, Star } from 'lucide-react';

interface Props {
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  maxPrice: number;
  setMaxPrice: (price: number) => void;
  selectedBrand: string;
  setSelectedBrand: (brand: string) => void;
  inStockOnly: boolean;
  setInStockOnly: (val: boolean) => void;
  minRating: number;
  setMinRating: (rating: number) => void;
  hasBulkDiscount: boolean;
  setHasBulkDiscount: (val: boolean) => void;
  resetFilters: () => void;
}

export function ProductFilterSidebar({
  selectedCategory,
  setSelectedCategory,
  maxPrice,
  setMaxPrice,
  selectedBrand,
  setSelectedBrand,
  inStockOnly,
  setInStockOnly,
  minRating,
  setMinRating,
  hasBulkDiscount,
  setHasBulkDiscount,
  resetFilters,
}: Props) {
  const BRANDS = ['Tranzita Pantry', 'Blue Tokai Coffee', 'Britannia Select', 'Logitech Pro', 'Featherlite Executive', 'HP Original', 'JK Copier Super', 'Scotch-Brite Pro', 'Amul Corporate'];

  return (
    <aside className="w-full lg:w-64 space-y-6 bg-white dark:bg-slate-800 p-6 rounded-3xl border border-slate-200 dark:border-slate-700/60 shadow-sm h-fit">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-tranzita-600 dark:text-tranzita-400" />
          <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
            Product Filters
          </h3>
        </div>
        <button
          onClick={resetFilters}
          className="text-xs font-semibold text-rose-500 hover:underline flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Categories ({CATEGORIES.length})
        </h4>
        <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-tranzita-600 text-white font-bold'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex justify-between items-center ${
                selectedCategory === cat.slug
                  ? 'bg-tranzita-600 text-white font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="text-[10px] opacity-75 font-mono">({cat.itemCount})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Filter Slider */}
      <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-700">
        <div className="flex justify-between items-center text-xs">
          <h4 className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Max Price
          </h4>
          <span className="font-bold text-tranzita-600 dark:text-tranzita-400">
            ₹{maxPrice.toLocaleString()}
          </span>
        </div>
        <input
          type="range"
          min={100}
          max={20000}
          step={200}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-tranzita-600"
        />
        <div className="flex justify-between text-[10px] text-slate-400 font-mono">
          <span>₹100</span>
          <span>₹20,000</span>
        </div>
      </div>

      {/* Brands Filter */}
      <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-700">
        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Popular Brands
        </h4>
        <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedBrand('all')}
            className={`w-full text-left px-2.5 py-1 rounded-lg text-xs ${
              selectedBrand === 'all' ? 'text-tranzita-600 font-bold' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            All Brands
          </button>
          {BRANDS.map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBrand(b)}
              className={`w-full text-left px-2.5 py-1 rounded-lg text-xs truncate ${
                selectedBrand === b ? 'text-tranzita-600 font-bold bg-tranzita-50 dark:bg-tranzita-950/50' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Stock & Rating Toggles */}
      <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-700 text-xs">
        <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-tranzita-600 rounded"
          />
          <span>In Stock Only</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={hasBulkDiscount}
            onChange={(e) => setHasBulkDiscount(e.target.checked)}
            className="w-4 h-4 accent-tranzita-600 rounded"
          />
          <span>Tiered Bulk Discount Deals</span>
        </label>

        <div>
          <span className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Minimum Rating</span>
          <div className="flex gap-2">
            {[0, 4, 4.5].map((r) => (
              <button
                key={r}
                onClick={() => setMinRating(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  minRating === r
                    ? 'bg-amber-500 text-white border-amber-500'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 border-transparent'
                }`}
              >
                {r === 0 ? 'Any' : `${r}+ ★`}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
