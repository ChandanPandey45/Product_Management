'use client';

import React from 'react';
import { CATEGORIES } from '@/data/productsData';
import { RotateCcw, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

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
  const BRANDS = [
    'Tranzita Pantry',
    'Blue Tokai Coffee',
    'Britannia Select',
    'Logitech Pro',
    'Featherlite Executive',
    'HP Original',
    'JK Copier Super',
    'Scotch-Brite Pro',
    'Amul Corporate',
  ];

  return (
    <Card className="w-full lg:w-64 space-y-6 p-6 shadow-sm h-fit border-border bg-card">
      <div className="flex items-center justify-between pb-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-primary animate-pulse" />
          <h3 className="font-extrabold text-foreground text-sm">
            Product Filters
          </h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="text-xs font-semibold text-destructive hover:bg-destructive/10 h-8 px-2 gap-1"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </Button>
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
          Categories ({CATEGORIES.length})
        </h4>
        <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                : 'text-foreground hover:bg-muted'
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
                  ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                  : 'text-foreground hover:bg-muted'
              }`}
            >
              <span className="truncate">{cat.name}</span>
              <span className="text-[10px] opacity-75 font-mono">({cat.itemCount})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Filter Slider */}
      <div className="space-y-2 pt-4 border-t border-border">
        <div className="flex justify-between items-center text-xs">
          <h4 className="font-bold uppercase tracking-wider text-muted-foreground">
            Max Price
          </h4>
          <span className="font-extrabold text-primary font-mono">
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
          className="w-full accent-primary cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
          <span>₹100</span>
          <span>₹20,000</span>
        </div>
      </div>

      {/* Brands Filter */}
      <div className="space-y-2 pt-4 border-t border-border">
        <h4 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
          Popular Brands
        </h4>
        <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
          <button
            onClick={() => setSelectedBrand('all')}
            className={`w-full text-left px-2.5 py-1 rounded-lg text-xs ${
              selectedBrand === 'all' ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            All Brands
          </button>
          {BRANDS.map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBrand(b)}
              className={`w-full text-left px-2.5 py-1 rounded-lg text-xs truncate ${
                selectedBrand === b
                  ? 'text-primary font-bold bg-primary/10'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {b}
            </button>
          ))}
        </div>
      </div>

      {/* Stock & Rating Toggles */}
      <div className="space-y-3 pt-4 border-t border-border text-xs">
        <label className="flex items-center gap-2 cursor-pointer text-foreground">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 accent-primary rounded"
          />
          <span>In Stock Only</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer text-foreground">
          <input
            type="checkbox"
            checked={hasBulkDiscount}
            onChange={(e) => setHasBulkDiscount(e.target.checked)}
            className="w-4 h-4 accent-primary rounded"
          />
          <span>Tiered Bulk Discount Deals</span>
        </label>

        <div>
          <span className="block text-[11px] font-bold text-muted-foreground uppercase mb-1">
            Minimum Rating
          </span>
          <div className="flex gap-2">
            {[0, 4, 4.5].map((r) => (
              <button
                key={r}
                onClick={() => setMinRating(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  minRating === r
                    ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                    : 'bg-muted text-muted-foreground border-transparent hover:text-foreground'
                }`}
              >
                {r === 0 ? 'Any' : `${r}+ ★`}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
