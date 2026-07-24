'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { PRODUCTS, ProductType, CATEGORIES } from '@/data/productsData';
import { ProductFilterSidebar } from '@/components/product/ProductFilterSidebar';
import { QuickViewModal } from '@/components/product/QuickViewModal';
import { useCart } from '@/context/CartContext';
import { useCompare } from '@/context/CompareContext';
import {
  Grid,
  List,
  Star,
  ShoppingBag,
  Heart,
  Eye,
  SlidersHorizontal,
  CheckCircle2,
  Search,
  Sparkles
} from 'lucide-react';

function ProductsContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialFeatured = searchParams.get('featured') === 'true';
  const initialDaily = searchParams.get('daily') === 'true';

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [maxPrice, setMaxPrice] = useState(20000);
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [hasBulkDiscount, setHasBulkDiscount] = useState(false);

  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price-low' | 'price-high' | 'popularity' | 'best-rated'>('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [quickViewProduct, setQuickViewProduct] = useState<ProductType | null>(null);

  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { addToCompare, isInCompare } = useCompare();

  // Reset filters
  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setMaxPrice(20000);
    setSelectedBrand('all');
    setInStockOnly(false);
    setMinRating(0);
    setHasBulkDiscount(false);
    setSortBy('featured');
  };

  // Filter logic
  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((prod) => {
      // Category
      if (selectedCategory !== 'all' && prod.categorySlug !== selectedCategory) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          prod.name.toLowerCase().includes(q) ||
          prod.brand.toLowerCase().includes(q) ||
          prod.sku.toLowerCase().includes(q) ||
          prod.categoryName.toLowerCase().includes(q);
        if (!matches) return false;
      }

      // Price
      const finalPrice = prod.price * (1 - prod.discountPercent / 100);
      if (finalPrice > maxPrice) return false;

      // Brand
      if (selectedBrand !== 'all' && prod.brand !== selectedBrand) return false;

      // In Stock
      if (inStockOnly && prod.stock <= 0) return false;

      // Rating
      if (minRating > 0 && prod.rating < minRating) return false;

      // Bulk Discount
      if (hasBulkDiscount && !prod.tieredPricing) return false;

      // Featured / Daily flags
      if (initialFeatured && !prod.isFeatured) return false;
      if (initialDaily && !prod.isDailyNeed) return false;

      return true;
    });
  }, [selectedCategory, searchQuery, maxPrice, selectedBrand, inStockOnly, minRating, hasBulkDiscount, initialFeatured, initialDaily]);

  // Sort logic
  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    if (sortBy === 'price-low') {
      list.sort((a, b) => a.price * (1 - a.discountPercent / 100) - b.price * (1 - b.discountPercent / 100));
    } else if (sortBy === 'price-high') {
      list.sort((a, b) => b.price * (1 - b.discountPercent / 100) - a.price * (1 - a.discountPercent / 100));
    } else if (sortBy === 'newest') {
      list.reverse();
    } else if (sortBy === 'best-rated') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'popularity') {
      list.sort((a, b) => b.reviewCount - a.reviewCount);
    }
    return list;
  }, [filteredProducts, sortBy]);

  const activeCategoryObj = CATEGORIES.find((c) => c.slug === selectedCategory);

  return (
    <div className="py-8 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4">
        {/* Breadcrumb & Header */}
        <div className="mb-6">
          <div className="text-xs text-slate-500 mb-1 flex items-center gap-1">
            <Link href="/" className="hover:underline">Home</Link>
            <span>/</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">Catalog</span>
            {activeCategoryObj && (
              <>
                <span>/</span>
                <span className="text-tranzita-600 font-bold">{activeCategoryObj.name}</span>
              </>
            )}
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {activeCategoryObj ? activeCategoryObj.name : 'All Workplace Products & Supplies'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Showing {sortedProducts.length} of {PRODUCTS.length} enterprise products
              </p>
            </div>

            {/* View Mode & Sort Controls */}
            <div className="flex items-center gap-3 self-end md:self-auto">
              <div className="flex items-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-tranzita-600 text-white' : 'text-slate-500'}`}
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg ${viewMode === 'list' ? 'bg-tranzita-600 text-white' : 'text-slate-500'}`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
              >
                <option value="featured">Sort by: Featured</option>
                <option value="newest">Sort by: Newest Arrivals</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="best-rated">Best Rated ★</option>
                <option value="popularity">Most Popular</option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Content Layout */}
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar Filters */}
          <ProductFilterSidebar
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            maxPrice={maxPrice}
            setMaxPrice={setMaxPrice}
            selectedBrand={selectedBrand}
            setSelectedBrand={setSelectedBrand}
            inStockOnly={inStockOnly}
            setInStockOnly={setInStockOnly}
            minRating={minRating}
            setMinRating={setMinRating}
            hasBulkDiscount={hasBulkDiscount}
            setHasBulkDiscount={setHasBulkDiscount}
            resetFilters={resetFilters}
          />

          {/* Product Listing Area */}
          <div className="flex-1">
            {sortedProducts.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800 space-y-4">
                <Search className="w-12 h-12 text-slate-400 mx-auto" />
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
                  No products matched your criteria
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try adjusting your filters, expanding your price range, or searching for broader terms.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-4 py-2 bg-tranzita-600 text-white rounded-xl text-xs font-semibold shadow"
                >
                  Reset All Filters
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {sortedProducts.map((prod) => {
                  const finalPrice = Math.round(prod.price * (1 - prod.discountPercent / 100));
                  const inWishlist = isInWishlist(prod.id);
                  const inCompare = isInCompare(prod.id);

                  return (
                    <div
                      key={prod.id}
                      className="group relative bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                    >
                      <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-950 overflow-hidden">
                        <img
                          src={prod.images[0]}
                          alt={prod.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />

                        {prod.discountPercent > 0 && (
                          <span className="absolute top-3 left-3 bg-rose-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow">
                            -{prod.discountPercent}%
                          </span>
                        )}

                        <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button
                            onClick={() => setQuickViewProduct(prod)}
                            className="p-2 bg-white text-slate-800 rounded-full hover:bg-tranzita-500 hover:text-white transition-all shadow"
                            title="Quick View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleWishlist(prod)}
                            className={`p-2 rounded-full transition-all shadow ${
                              inWishlist ? 'bg-rose-500 text-white' : 'bg-white text-slate-800 hover:bg-rose-500 hover:text-white'
                            }`}
                            title="Wishlist"
                          >
                            <Heart className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => addToCompare(prod)}
                            className={`p-2 rounded-full transition-all shadow ${
                              inCompare ? 'bg-tranzita-600 text-white' : 'bg-white text-slate-800 hover:bg-tranzita-600 hover:text-white'
                            }`}
                            title="Compare"
                          >
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                        <div>
                          <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                            <span className="font-semibold text-tranzita-600 dark:text-tranzita-400">{prod.brand}</span>
                            <span className="font-mono">SKU: {prod.sku}</span>
                          </div>
                          <Link
                            href={`/product/${prod.id}`}
                            className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 hover:text-tranzita-600"
                          >
                            {prod.name}
                          </Link>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1">
                          <div className="flex items-center gap-1 text-amber-500 font-bold">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            <span>{prod.rating}</span>
                          </div>
                          <span className="text-[10px] font-semibold text-emerald-600">
                            In Stock ({prod.stock})
                          </span>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <div>
                            <span className="text-base font-black text-slate-900 dark:text-white">
                              ₹{finalPrice.toLocaleString()}
                            </span>
                            {prod.discountPercent > 0 && (
                              <span className="text-xs text-slate-400 line-through ml-1">
                                ₹{prod.price}
                              </span>
                            )}
                          </div>

                          <button
                            onClick={() => addToCart(prod, 1)}
                            className="px-3 py-1.5 bg-tranzita-600 hover:bg-tranzita-700 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow"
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
            ) : (
              /* List View */
              <div className="space-y-4">
                {sortedProducts.map((prod) => {
                  const finalPrice = Math.round(prod.price * (1 - prod.discountPercent / 100));
                  return (
                    <div
                      key={prod.id}
                      className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row gap-4 items-center"
                    >
                      <img
                        src={prod.images[0]}
                        alt={prod.name}
                        className="w-32 h-32 object-cover rounded-2xl bg-slate-100"
                      />
                      <div className="flex-1 space-y-1">
                        <span className="text-xs font-bold text-tranzita-600">{prod.brand} • {prod.categoryName}</span>
                        <Link href={`/product/${prod.id}`} className="block font-extrabold text-base text-slate-900 dark:text-white hover:underline">
                          {prod.name}
                        </Link>
                        <p className="text-xs text-slate-500 line-clamp-2">{prod.description}</p>
                        <div className="flex gap-3 text-xs text-slate-400">
                          <span>SKU: {prod.sku}</span>
                          <span>Rating: ★ {prod.rating}</span>
                          <span className="text-emerald-600 font-semibold">Stock: {prod.stock}</span>
                        </div>
                      </div>

                      <div className="text-right sm:border-l border-slate-200 dark:border-slate-800 pl-4 space-y-2">
                        <div>
                          <span className="text-xl font-black text-slate-900 dark:text-white">
                            ₹{finalPrice.toLocaleString()}
                          </span>
                          <p className="text-[10px] text-slate-400">Excl. GST</p>
                        </div>

                        <button
                          onClick={() => addToCart(prod, 1)}
                          className="w-full px-4 py-2 bg-tranzita-600 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-500">Loading catalog...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
