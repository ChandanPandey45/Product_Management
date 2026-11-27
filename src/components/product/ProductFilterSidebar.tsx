'use client';

import React, { useState } from 'react';
import { CATEGORIES } from '@/data/productsData';
import { RotateCcw, Filter, ChevronDown, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';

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

const BRAND_OPTIONS = [{ value: 'all', label: 'All Brands' }, ...BRANDS.map((b) => ({ value: b, label: b }))];

const sectionTitle = 'font-bold text-[11px] uppercase tracking-wider text-muted-foreground';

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
  // Collapsible on mobile; always visible on lg+
  const [open, setOpen] = useState(false);

  return (
    <Card className="w-full lg:w-64 lg:flex-shrink-0 p-4 sm:p-5 shadow-sm h-fit lg:sticky lg:top-24">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="product-filters"
          className="flex items-center gap-2 lg:cursor-default rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Filter className="w-4 h-4 text-primary" />
          <h3 className="font-extrabold text-foreground text-sm">Filters</h3>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform lg:hidden ${open ? 'rotate-180' : ''}`} />
        </button>
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="text-xs font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2 gap-1"
        >
          <RotateCcw className="w-3 h-3" /> Reset
        </Button>
      </div>

      <div id="product-filters" className={`${open ? 'block' : 'hidden'} lg:block space-y-5 mt-4 pt-4 border-t border-border`}>
        <fieldset className="space-y-2">
          <legend className={sectionTitle}>Categories ({CATEGORIES.length})</legend>
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            {[{ id: 'all', slug: 'all', name: 'All Categories', itemCount: null as number | null }, ...CATEGORIES].map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex justify-between items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    active ? 'bg-primary text-primary-foreground font-bold shadow-sm' : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  {cat.itemCount !== null && <span className="text-[10px] opacity-75 font-mono">({cat.itemCount})</span>}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-2 pt-4 border-t border-border">
          <div className="flex justify-between items-center text-xs">
            <label htmlFor="max-price" className={sectionTitle}>Max Price</label>
            <span className="font-extrabold text-primary font-mono">₹{maxPrice.toLocaleString('en-IN')}</span>
          </div>
          <input
            id="max-price"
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

        <div className="space-y-2 pt-4 border-t border-border">
          <span className={sectionTitle}>Brand</span>
          <Select value={selectedBrand} onValueChange={setSelectedBrand} options={BRAND_OPTIONS} ariaLabel="Filter by brand" />
        </div>

        <div className="space-y-3 pt-4 border-t border-border text-xs">
          <label className="flex items-center gap-2.5 cursor-pointer text-foreground font-medium">
            <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="w-4 h-4 accent-primary rounded" />
            <span>In Stock Only</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer text-foreground font-medium">
            <input type="checkbox" checked={hasBulkDiscount} onChange={(e) => setHasBulkDiscount(e.target.checked)} className="w-4 h-4 accent-primary rounded" />
            <span>Tiered Bulk Discount Deals</span>
          </label>

          <div>
            <span className={`${sectionTitle} block mb-1.5`}>Minimum Rating</span>
            <div className="flex gap-2" role="group" aria-label="Minimum rating">
              {[0, 4, 4.5].map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={minRating === r}
                  onClick={() => setMinRating(r)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    minRating === r
                      ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                      : 'bg-muted text-muted-foreground border-transparent hover:text-foreground'
                  }`}
                >
                  {r === 0 ? 'Any' : (<>{r}+ <Star className="w-3 h-3 fill-current" /></>)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
