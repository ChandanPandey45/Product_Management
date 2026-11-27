'use client';

import React, { useState, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { PRODUCTS, ProductType, CATEGORIES } from '@/data/productsData';
import { ProductFilterSidebar } from '@/components/product/ProductFilterSidebar';
import { QuickViewModal } from '@/components/product/QuickViewModal';
import { useCart } from '@/context/CartContext';
import { useCompare } from '@/context/CompareContext';
import { Grid, List, Star, ShoppingBag, Heart, Eye, SlidersHorizontal, Search, ChevronRight, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

type SortKey = 'featured' | 'newest' | 'price-low' | 'price-high' | 'popularity' | 'best-rated';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'price-low', label: 'Price: Low to High' },
  { value: 'price-high', label: 'Price: High to Low' },
  { value: 'best-rated', label: 'Best Rated' },
  { value: 'popularity', label: 'Most Popular' },
];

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

  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [quickViewProduct, setQuickViewProduct] = useState<ProductType | null>(null);

  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { addToCompare, isInCompare } = useCompare();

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

  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((prod) => {
      if (selectedCategory !== 'all' && prod.categorySlug !== selectedCategory) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          prod.name.toLowerCase().includes(q) ||
          prod.brand.toLowerCase().includes(q) ||
          prod.sku.toLowerCase().includes(q) ||
          prod.categoryName.toLowerCase().includes(q);
        if (!matches) return false;
      }

      const finalPrice = prod.price * (1 - prod.discountPercent / 100);
      if (finalPrice > maxPrice) return false;
      if (selectedBrand !== 'all' && prod.brand !== selectedBrand) return false;
      if (inStockOnly && prod.stock <= 0) return false;
      if (minRating > 0 && prod.rating < minRating) return false;
      if (hasBulkDiscount && !prod.tieredPricing) return false;
      if (initialFeatured && !prod.isFeatured) return false;
      if (initialDaily && !prod.isDailyNeed) return false;

      return true;
    });
  }, [selectedCategory, searchQuery, maxPrice, selectedBrand, inStockOnly, minRating, hasBulkDiscount, initialFeatured, initialDaily]);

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

  const handleAdd = (prod: ProductType) => {
    addToCart(prod, 1);
    toast.success(`${prod.name} added to cart`);
  };

  const handleCompare = (prod: ProductType) => {
    if (isInCompare(prod.id)) {
      toast.info('Already in your comparison list');
      return;
    }
    if (addToCompare(prod)) toast.success('Added to compare');
  };

  const handleWishlist = (prod: ProductType) => {
    const was = isInWishlist(prod.id);
    toggleWishlist(prod);
    toast(was ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  const hasActiveFilters =
    selectedCategory !== 'all' || selectedBrand !== 'all' || !!searchQuery || inStockOnly || minRating > 0 || hasBulkDiscount;

  const iconBtn =
    'h-9 w-9 rounded-full inline-flex items-center justify-center shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="py-8 min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-6">
          <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground mb-2 flex items-center gap-1 flex-wrap">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="font-semibold text-foreground">Catalog</span>
            {activeCategoryObj && (
              <>
                <ChevronRight className="w-3 h-3" />
                <span className="text-primary font-bold">{activeCategoryObj.name}</span>
              </>
            )}
          </nav>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                {activeCategoryObj ? activeCategoryObj.name : 'All Workplace Products & Supplies'}
              </h1>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Showing {sortedProducts.length} of {PRODUCTS.length} enterprise products
              </p>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-56">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="pl-9"
                />
              </div>
              <div role="group" aria-label="View mode" className="flex items-center bg-card border border-border rounded-xl p-1">
                {([['grid', Grid, 'Grid view'], ['list', List, 'List view']] as const).map(([mode, Icon, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    aria-label={label}
                    aria-pressed={viewMode === mode}
                    className={`p-2 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      viewMode === mode ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
              <div className="w-48 hidden sm:block">
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)} options={SORT_OPTIONS} ariaLabel="Sort products" />
              </div>
            </div>
          </div>
          <div className="sm:hidden mt-3">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)} options={SORT_OPTIONS} ariaLabel="Sort products" />
          </div>

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 mt-4">
              {selectedCategory !== 'all' && (
                <Badge variant="info" className="gap-1">
                  {activeCategoryObj?.name ?? selectedCategory}
                  <button type="button" aria-label="Clear category filter" onClick={() => setSelectedCategory('all')}><X className="w-3 h-3" /></button>
                </Badge>
              )}
              {selectedBrand !== 'all' && (
                <Badge variant="info" className="gap-1">
                  {selectedBrand}
                  <button type="button" aria-label="Clear brand filter" onClick={() => setSelectedBrand('all')}><X className="w-3 h-3" /></button>
                </Badge>
              )}
              {searchQuery && (
                <Badge variant="info" className="gap-1">
                  &ldquo;{searchQuery}&rdquo;
                  <button type="button" aria-label="Clear search" onClick={() => setSearchQuery('')}><X className="w-3 h-3" /></button>
                </Badge>
              )}
              {inStockOnly && <Badge variant="success">In stock</Badge>}
              {hasBulkDiscount && <Badge variant="accent">Bulk deals</Badge>}
              {minRating > 0 && <Badge variant="warning">{minRating}+ stars</Badge>}
            </div>
          )}
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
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

          <div className="flex-1 min-w-0">
            {sortedProducts.length === 0 ? (
              <div className="bg-card rounded-2xl p-12 text-center border border-border space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-muted text-muted-foreground flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">No products matched your criteria</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Try adjusting your filters, expanding your price range, or searching for broader terms.
                </p>
                <Button onClick={resetFilters} size="sm">Reset All Filters</Button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {sortedProducts.map((prod) => {
                  const finalPrice = Math.round(prod.price * (1 - prod.discountPercent / 100));
                  const inWishlist = isInWishlist(prod.id);
                  const inCompare = isInCompare(prod.id);
                  const out = prod.stock <= 0;

                  return (
                    <div
                      key={prod.id}
                      className="group relative bg-card rounded-2xl overflow-hidden border border-border shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 flex flex-col"
                    >
                      <div className="relative h-48 w-full bg-muted overflow-hidden">
                        <img
                          src={prod.images[0]}
                          alt={prod.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        {prod.discountPercent > 0 && (
                          <Badge variant="destructive" className="absolute top-3 left-3">-{prod.discountPercent}%</Badge>
                        )}
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <button type="button" onClick={() => setQuickViewProduct(prod)} aria-label="Quick view" title="Quick View" className={`${iconBtn} bg-card text-foreground hover:bg-primary hover:text-primary-foreground`}>
                            <Eye className="w-4 h-4" />
                          </button>
                          <button type="button" onClick={() => handleWishlist(prod)} aria-label="Toggle wishlist" aria-pressed={inWishlist} title="Wishlist" className={`${iconBtn} ${inWishlist ? 'bg-destructive text-destructive-foreground' : 'bg-card text-foreground hover:bg-destructive hover:text-destructive-foreground'}`}>
                            <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
                          </button>
                          <button type="button" onClick={() => handleCompare(prod)} aria-label="Add to compare" aria-pressed={inCompare} title="Compare" className={`${iconBtn} ${inCompare ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground hover:bg-primary hover:text-primary-foreground'}`}>
                            <SlidersHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col gap-2">
                        <div className="flex justify-between text-[11px] text-muted-foreground">
                          <span className="font-bold text-primary truncate">{prod.brand}</span>
                          <span className="font-mono">{prod.sku}</span>
                        </div>
                        <Link href={`/product/${prod.id}`} className="font-bold text-sm text-foreground line-clamp-2 hover:text-primary transition-colors">
                          {prod.name}
                        </Link>
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-1 text-amber-500 font-bold">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            <span>{prod.rating}</span>
                          </div>
                          {out ? <Badge variant="destructive">Out of stock</Badge> : <Badge variant="success">In Stock ({prod.stock})</Badge>}
                        </div>
                        <div className="mt-auto pt-3 border-t border-border flex items-center justify-between">
                          <div>
                            <span className="text-lg font-black text-foreground">₹{finalPrice.toLocaleString('en-IN')}</span>
                            {prod.discountPercent > 0 && (
                              <span className="text-xs text-muted-foreground line-through ml-1.5">₹{prod.price}</span>
                            )}
                          </div>
                          <Button size="sm" disabled={out} onClick={() => handleAdd(prod)} className="gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5" /> Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {sortedProducts.map((prod) => {
                  const finalPrice = Math.round(prod.price * (1 - prod.discountPercent / 100));
                  const out = prod.stock <= 0;
                  return (
                    <div key={prod.id} className="bg-card rounded-2xl p-4 border border-border shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row gap-4 sm:items-center">
                      <img src={prod.images[0]} alt={prod.name} loading="lazy" className="w-full sm:w-32 h-40 sm:h-32 object-cover rounded-xl bg-muted" />
                      <div className="flex-1 min-w-0 space-y-1">
                        <span className="text-xs font-bold text-primary">{prod.brand} • {prod.categoryName}</span>
                        <Link href={`/product/${prod.id}`} className="block font-extrabold text-base text-foreground hover:text-primary transition-colors">
                          {prod.name}
                        </Link>
                        <p className="text-xs text-muted-foreground line-clamp-2">{prod.description}</p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                          <span className="font-mono">{prod.sku}</span>
                          <span className="flex items-center gap-1 text-amber-500 font-bold"><Star className="w-3 h-3 fill-amber-400" />{prod.rating}</span>
                          {out ? <Badge variant="destructive">Out of stock</Badge> : <Badge variant="success">Stock: {prod.stock}</Badge>}
                        </div>
                      </div>
                      <div className="sm:text-right sm:border-l border-border sm:pl-4 flex sm:block items-center justify-between gap-3 sm:space-y-2">
                        <div>
                          <span className="text-xl font-black text-foreground">₹{finalPrice.toLocaleString('en-IN')}</span>
                          <p className="text-[10px] text-muted-foreground">Excl. GST</p>
                        </div>
                        <div className="flex gap-2 sm:justify-end">
                          <Button variant="outline" size="icon-sm" aria-label="Quick view" onClick={() => setQuickViewProduct(prod)}>
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button size="sm" disabled={out} onClick={() => handleAdd(prod)} className="gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5" /> Add to Cart
                          </Button>
                        </div>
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
        <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
      )}
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="py-8 min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        <Skeleton className="h-8 w-72" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <ProductsContent />
    </Suspense>
  );
}
