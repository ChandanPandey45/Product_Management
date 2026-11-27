'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Star,
  ShoppingBag,
  Heart,
  Eye,
  SlidersHorizontal,
  CheckCircle2,
  Sparkles,
  PackageSearch,
} from 'lucide-react';
import { PRODUCTS, ProductType } from '@/data/productsData';
import { useCart } from '@/context/CartContext';
import { useCompare } from '@/context/CompareContext';
import { QuickViewModal } from '@/components/product/QuickViewModal';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Props {
  title?: string;
  subtitle?: string;
  productsList?: ProductType[];
  filterType?: 'featured' | 'daily' | 'all';
}

const overlayBtn =
  'p-2.5 rounded-full transition-all shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function FeaturedProductsGrid({
  title = "Featured Corporate Essentials",
  subtitle = "High-rated office snacks, stationery, coffee beans, and technology accessories.",
  productsList,
  filterType = 'featured'
}: Props) {
  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { addToCompare, isInCompare } = useCompare();

  const [quickViewProduct, setQuickViewProduct] = useState<ProductType | null>(null);

  const displayedProducts = productsList || (
    filterType === 'featured'
      ? PRODUCTS.filter((p) => p.isFeatured).slice(0, 8)
      : filterType === 'daily'
      ? PRODUCTS.filter((p) => p.isDailyNeed).slice(0, 8)
      : PRODUCTS.slice(0, 8)
  );

  return (
    <section className="py-14 sm:py-16 bg-background transition-colors">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10">
          <div>
            <Badge variant="warning" className="gap-1.5 px-3 py-1 uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Verified Top Sellers</span>
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">{title}</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-xl">{subtitle}</p>
          </div>

          <Link href="/products" className="text-xs font-bold text-primary hover:underline">
            Explore 100+ Catalog Products →
          </Link>
        </div>

        {displayedProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-16 text-center space-y-2">
            <PackageSearch className="w-10 h-10 mx-auto text-muted-foreground/60" />
            <p className="text-sm font-bold text-foreground">No products to show yet</p>
            <p className="text-xs text-muted-foreground">Check back soon or browse the full catalogue.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {displayedProducts.map((prod) => {
              const finalPrice = Math.round(prod.price * (1 - prod.discountPercent / 100));
              const inWishlist = isInWishlist(prod.id);
              const inCompare = isInCompare(prod.id);

              return (
                <div
                  key={prod.id}
                  className="group relative bg-card rounded-2xl overflow-hidden border border-border/80 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                >
                  <div className="relative h-56 w-full overflow-hidden bg-muted">
                    <img
                      src={prod.images[0]}
                      alt={prod.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {prod.discountPercent > 0 && (
                      <span className="absolute top-3 left-3 bg-rose-500 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow">
                        -{prod.discountPercent}% OFF
                      </span>
                    )}

                    {prod.tieredPricing && (
                      <span className="absolute top-3 right-3 bg-primary text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-md shadow">
                        Bulk Tier Deals
                      </span>
                    )}

                    {/* Quick actions: visible on hover and on keyboard focus */}
                    <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuickViewProduct(prod)}
                        className={`${overlayBtn} bg-white text-slate-800 hover:bg-primary hover:text-white`}
                        title="Quick View"
                        aria-label={`Quick view ${prod.name}`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleWishlist(prod)}
                        aria-pressed={inWishlist}
                        className={`${overlayBtn} ${
                          inWishlist ? 'bg-rose-500 text-white' : 'bg-white text-slate-800 hover:bg-rose-500 hover:text-white'
                        }`}
                        title="Add to Wishlist"
                        aria-label={`${inWishlist ? 'Remove' : 'Add'} ${prod.name} ${inWishlist ? 'from' : 'to'} wishlist`}
                      >
                        <Heart className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => addToCompare(prod)}
                        aria-pressed={inCompare}
                        className={`${overlayBtn} ${
                          inCompare ? 'bg-primary text-primary-foreground' : 'bg-white text-slate-800 hover:bg-primary hover:text-white'
                        }`}
                        title="Compare Specs"
                        aria-label={`Compare ${prod.name}`}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span className="font-semibold text-primary">{prod.brand}</span>
                        <span className="text-[10px] uppercase font-mono bg-muted px-1.5 py-0.5 rounded">
                          SKU: {prod.sku}
                        </span>
                      </div>

                      <Link
                        href={`/product/${prod.id}`}
                        className="font-bold text-sm text-foreground line-clamp-2 hover:text-primary transition-colors"
                      >
                        {prod.name}
                      </Link>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-400" aria-hidden="true" />
                        <span className="font-bold text-foreground">{prod.rating}</span>
                        <span className="text-muted-foreground">({prod.reviewCount})</span>
                      </div>

                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> In Stock ({prod.stock})
                      </span>
                    </div>

                    <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-lg font-black text-foreground">₹{finalPrice.toLocaleString('en-IN')}</span>
                          {prod.discountPercent > 0 && (
                            <span className="text-xs text-muted-foreground line-through">₹{prod.price}</span>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground font-medium">Excl. 18% GST</span>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => {
                          addToCart(prod, 1);
                          toast.success(`${prod.name} added to cart`);
                        }}
                        className="gap-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {quickViewProduct && (
        <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
      )}
    </section>
  );
}
