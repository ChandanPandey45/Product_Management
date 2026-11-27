'use client';

import React from 'react';
import Link from 'next/link';
import { X, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { useCompare } from '@/context/CompareContext';
import { Button } from '@/components/ui/button';

export function CompareDrawer() {
  const { compareList, removeFromCompare, clearCompare, isCompareOpen, setIsCompareOpen } = useCompare();

  if (!isCompareOpen || compareList.length === 0) return null;

  return (
    <aside
      aria-label="Product comparison"
      className="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-primary/40 shadow-2xl shadow-black/20 p-3 sm:p-4 animate-fade-up"
    >
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3 lg:gap-4">
        <div className="flex items-center justify-between lg:justify-start gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shadow-primary/25">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-foreground text-sm">Compare ({compareList.length}/4)</h4>
              <p className="text-xs text-muted-foreground hidden sm:block">Specs, bulk pricing & stock levels</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCompareOpen(false)}
            aria-label="Close comparison bar"
            className="lg:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ul className="flex items-center gap-3 overflow-x-auto py-1 max-w-full lg:flex-1 lg:justify-center">
          {compareList.map((prod) => (
            <li
              key={prod.id}
              className="flex items-center gap-2.5 bg-muted border border-border px-3 py-1.5 rounded-xl min-w-[200px] flex-shrink-0"
            >
              <img src={prod.images[0]} alt="" className="w-8 h-8 object-cover rounded-lg" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{prod.name}</p>
                <p className="text-[10px] text-primary font-bold">₹{Math.round(prod.price * (1 - prod.discountPercent / 100)).toLocaleString('en-IN')}</p>
              </div>
              <button
                type="button"
                onClick={() => removeFromCompare(prod.id)}
                aria-label={`Remove ${prod.name} from comparison`}
                className="text-muted-foreground hover:text-destructive p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={clearCompare} className="hover:text-destructive">
            Clear All
          </Button>
          <Button asChild size="sm" className="gap-1 flex-1 lg:flex-none">
            <Link href="/compare" onClick={() => setIsCompareOpen(false)}>
              Compare Now <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </Button>
          <button
            type="button"
            onClick={() => setIsCompareOpen(false)}
            aria-label="Close comparison bar"
            className="hidden lg:inline-flex p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
