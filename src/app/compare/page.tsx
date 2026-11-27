'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCompare } from '@/context/CompareContext';
import { useCart } from '@/context/CartContext';
import { SlidersHorizontal, Trash2, ShoppingBag, ArrowLeft, Star, CheckCircle2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

export default function ComparePage() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();
  const [confirmClear, setConfirmClear] = useState(false);

  if (compareList.length === 0) {
    return (
      <div className="py-16 px-4 min-h-screen bg-background">
        <div className="max-w-md mx-auto bg-card rounded-2xl border border-border p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
            <SlidersHorizontal className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold text-foreground">No products added for comparison</h2>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Add up to 4 products from the catalogue to compare pricing, specs, and bulk deals.
          </p>
          <Button asChild>
            <Link href="/products">Explore Products Catalog</Link>
          </Button>
        </div>
      </div>
    );
  }

  const rowLabel = 'p-4 font-bold text-xs text-muted-foreground uppercase tracking-wider text-left align-middle sticky left-0 bg-card z-10';

  return (
    <div className="py-8 sm:py-10 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Product Comparison <span className="text-muted-foreground font-bold">({compareList.length}/4)</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-1 font-medium">Compare specifications, bulk discounts & stock availability</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild className="gap-1">
              <Link href="/products"><ArrowLeft className="w-3.5 h-3.5" /> Back to Products</Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)} className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-1">
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </Button>
          </div>
        </div>

        <div className="bg-card rounded-2xl border border-border shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">Side-by-side product comparison</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className={rowLabel}>Product</th>
                {compareList.map((prod) => (
                  <th key={prod.id} scope="col" className="p-4 min-w-[210px] text-center align-top font-normal">
                    <div className="relative space-y-2">
                      <button
                        type="button"
                        onClick={() => {
                          removeFromCompare(prod.id);
                          toast(`${prod.name} removed from compare`);
                        }}
                        aria-label={`Remove ${prod.name} from comparison`}
                        className="absolute -top-1 -right-1 p-1.5 text-muted-foreground hover:text-destructive bg-muted rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <img src={prod.images[0]} alt={prod.name} className="w-24 h-24 object-cover rounded-xl mx-auto border border-border bg-muted" />
                      <Link href={`/product/${prod.id}`} className="block font-bold text-sm text-foreground line-clamp-2 hover:text-primary transition-colors">
                        {prod.name}
                      </Link>
                      <p className="text-[11px] text-primary font-bold">{prod.brand}</p>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <tr>
                <th scope="row" className={rowLabel}>Unit Price</th>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center">
                    <span className="font-black text-base text-foreground">₹{Math.round(p.price * (1 - p.discountPercent / 100)).toLocaleString('en-IN')}</span>
                    {p.discountPercent > 0 && (
                      <div className="mt-1"><Badge variant="success">{p.discountPercent}% off</Badge></div>
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <th scope="row" className={rowLabel}>Stock</th>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center">
                    {p.stock > 0 ? (
                      <Badge variant="success" className="gap-1"><CheckCircle2 className="w-3 h-3" /> {p.stock} Units</Badge>
                    ) : (
                      <Badge variant="destructive">Out of stock</Badge>
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <th scope="row" className={rowLabel}>User Rating</th>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center font-bold text-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {p.rating}
                      <span className="text-muted-foreground font-medium">({p.reviewCount})</span>
                    </span>
                  </td>
                ))}
              </tr>

              <tr>
                <th scope="row" className={rowLabel}>Action</th>
                {compareList.map((p) => (
                  <td key={p.id} className="p-4 text-center">
                    <Button
                      size="sm"
                      disabled={p.stock <= 0}
                      onClick={() => {
                        addToCart(p, 1);
                        toast.success(`${p.name} added to cart`);
                      }}
                      className="gap-1.5"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear comparison?"
        description="All products will be removed from your comparison list."
        confirmLabel="Clear All"
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          clearCompare();
          setConfirmClear(false);
          toast('Comparison cleared');
        }}
      />
    </div>
  );
}
