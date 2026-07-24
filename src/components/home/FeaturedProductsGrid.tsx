'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Star,
  ShoppingBag,
  Heart,
  Eye,
  SlidersHorizontal,
  CheckCircle2,
  Percent,
  Sparkles
} from 'lucide-react';
import { PRODUCTS, ProductType } from '@/data/productsData';
import { useCart } from '@/context/CartContext';
import { useCompare } from '@/context/CompareContext';
import { QuickViewModal } from '@/components/product/QuickViewModal';

interface Props {
  title?: string;
  subtitle?: string;
  productsList?: ProductType[];
  filterType?: 'featured' | 'daily' | 'all';
}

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
    <section className="py-16 bg-white dark:bg-slate-900 transition-colors">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Verified Top Sellers</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {title}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              {subtitle}
            </p>
          </div>

          <Link
            href="/products"
            className="text-xs font-bold text-tranzita-600 dark:text-tranzita-400 hover:underline"
          >
            Explore 100+ Catalog Products →
          </Link>
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {displayedProducts.map((prod) => {
            const finalPrice = Math.round(prod.price * (1 - prod.discountPercent / 100));
            const inWishlist = isInWishlist(prod.id);
            const inCompare = isInCompare(prod.id);

            return (
              <div
                key={prod.id}
                className="group relative bg-white dark:bg-slate-800/80 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700/60 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
              >
                {/* Top Badge Overlay */}
                <div className="relative h-56 w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                  <img
                    src={prod.images[0]}
                    alt={prod.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Discount Badge */}
                  {prod.discountPercent > 0 && (
                    <span className="absolute top-3 left-3 bg-rose-500 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow">
                      -{prod.discountPercent}% OFF
                    </span>
                  )}

                  {/* Tiered Discount Badge Indicator */}
                  {prod.tieredPricing && (
                    <span className="absolute top-3 right-3 bg-tranzita-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow">
                      Bulk Tier Deals
                    </span>
                  )}

                  {/* Quick Action Overlay Buttons */}
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      onClick={() => setQuickViewProduct(prod)}
                      className="p-2.5 bg-white text-slate-800 rounded-full hover:bg-tranzita-500 hover:text-white transition-all shadow"
                      title="Quick View"
                    >
                      <Eye className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => toggleWishlist(prod)}
                      className={`p-2.5 rounded-full transition-all shadow ${
                        inWishlist
                          ? 'bg-rose-500 text-white'
                          : 'bg-white text-slate-800 hover:bg-rose-500 hover:text-white'
                      }`}
                      title="Add to Wishlist"
                    >
                      <Heart className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => addToCompare(prod)}
                      className={`p-2.5 rounded-full transition-all shadow ${
                        inCompare
                          ? 'bg-tranzita-600 text-white'
                          : 'bg-white text-slate-800 hover:bg-tranzita-600 hover:text-white'
                      }`}
                      title="Compare Specs"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Product Content Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-tranzita-600 dark:text-tranzita-400">
                        {prod.brand}
                      </span>
                      <span className="text-[10px] uppercase font-mono bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                        SKU: {prod.sku}
                      </span>
                    </div>

                    <Link
                      href={`/product/${prod.id}`}
                      className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 hover:text-tranzita-600 dark:hover:text-tranzita-400 transition-colors"
                    >
                      {prod.name}
                    </Link>
                  </div>

                  {/* Rating Stars & Stock */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <div className="flex items-center gap-1 text-amber-500">
                      <Star className="w-3.5 h-3.5 fill-amber-400" />
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {prod.rating}
                      </span>
                      <span className="text-slate-400">({prod.reviewCount})</span>
                    </div>

                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> In Stock ({prod.stock})
                    </span>
                  </div>

                  {/* Price & Add to Cart */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
                    <div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-lg font-black text-slate-900 dark:text-white">
                          ₹{finalPrice.toLocaleString()}
                        </span>
                        {prod.discountPercent > 0 && (
                          <span className="text-xs text-slate-400 line-through">
                            ₹{prod.price}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">Excl. 18% GST</span>
                    </div>

                    <button
                      onClick={() => addToCart(prod, 1)}
                      className="px-3.5 py-2 bg-tranzita-600 hover:bg-tranzita-700 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-all"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick View Popover Modal */}
      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </section>
  );
}
