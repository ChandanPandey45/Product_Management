'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { PRODUCTS } from '@/data/productsData';
import { useCart } from '@/context/CartContext';
import { useCompare } from '@/context/CompareContext';
import {
  Star,
  ShoppingBag,
  Heart,
  SlidersHorizontal,
  Truck,
  ShieldCheck,
  RotateCcw,
  CheckCircle2,
  FileText,
  Plus,
  Minus,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

type TabKey = 'desc' | 'specs' | 'reviews';

export default function ProductDetailPage() {
  const params = useParams();
  const productId = params.id as string;

  const product = PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0];

  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { addToCompare, isInCompare } = useCompare();

  const [selectedImage, setSelectedImage] = useState(product.images[0]);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<TabKey>('desc');
  const [pincode, setPincode] = useState('');
  const [deliveryResult, setDeliveryResult] = useState<{ ok: boolean; text: string } | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewsList, setReviewsList] = useState([
    { id: '1', name: 'Rohan Sharma (Procurement Head)', rating: 5, date: '2 days ago', comment: 'Extremely satisfied with the product quality and instant GST billing!' },
    { id: '2', name: 'Ananya Verma (Office Manager)', rating: 4, date: '1 week ago', comment: 'Delivered fast within 24 hours. Tiered bulk discounts helped save our budget.' },
  ]);

  const finalPrice = Math.round(product.price * (1 - product.discountPercent / 100));
  const inWishlist = isInWishlist(product.id);
  const inCompare = isInCompare(product.id);

  const relatedProducts = PRODUCTS.filter(
    (p) => p.categorySlug === product.categorySlug && p.id !== product.id
  ).slice(0, 4);

  const handleCheckDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (pincode.trim().length >= 6) {
      setDeliveryResult({ ok: true, text: 'Express delivery available. Guaranteed delivery by tomorrow, 5 PM.' });
    } else {
      setDeliveryResult({ ok: false, text: 'Please enter a valid 6-digit pincode.' });
    }
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setReviewsList([
      { id: Date.now().toString(), name: 'You (Verified Buyer)', rating: reviewRating, date: 'Just now', comment: reviewComment },
      ...reviewsList,
    ]);
    setReviewComment('');
    toast.success('Thank you! Your product review has been submitted.');
  };

  const handleAdd = () => {
    addToCart(product, quantity);
    toast.success(`${quantity} x ${product.name} added to cart`);
  };

  const handleCompare = () => {
    if (inCompare) {
      toast.info('Already in your comparison list');
      return;
    }
    if (addToCompare(product)) toast.success('Added to compare');
  };

  const handleWishlist = () => {
    toggleWishlist(product);
    toast(inWishlist ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'desc', label: 'Overview' },
    { key: 'specs', label: 'Specifications' },
    { key: 'reviews', label: `Reviews (${reviewsList.length})` },
  ];

  const card = 'bg-card rounded-2xl border border-border shadow-sm';
  const stepBtn =
    'p-2.5 text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <div className="py-8 sm:py-10 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8 sm:space-y-10">
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground flex items-center gap-1 flex-wrap">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/products" className="hover:text-foreground transition-colors">Products</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href={`/products?category=${product.categorySlug}`} className="hover:text-foreground transition-colors">
            {product.categoryName}
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="font-bold text-foreground truncate max-w-[14rem]">{product.name}</span>
        </nav>

        <div className={`${card} p-5 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8`}>
          <div className="lg:col-span-5 space-y-4">
            <div className="aspect-square sm:h-96 sm:aspect-auto w-full rounded-2xl bg-muted overflow-hidden border border-border">
              <img src={selectedImage} alt={product.name} className="w-full h-full object-cover" />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    aria-label={`Show image ${idx + 1}`}
                    aria-pressed={selectedImage === img}
                    className={`w-20 h-20 rounded-xl border-2 overflow-hidden flex-shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selectedImage === img ? 'border-primary shadow' : 'border-border opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <Badge variant="info">{product.brand} Official</Badge>
                <span className="text-xs font-mono text-muted-foreground">SKU: {product.sku}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-tight">{product.name}</h1>

              <div className="flex flex-wrap items-center gap-3 my-3 text-xs">
                <div className="flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-foreground">{product.rating}</span>
                  <span className="text-muted-foreground">({product.reviewCount} Reviews)</span>
                </div>
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> In Stock ({product.stock} Units)
                </Badge>
              </div>

              {product.tieredPricing && (
                <div className="my-4 p-4 bg-primary/5 rounded-2xl border border-primary/20 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Corporate Tiered Quantity Discounts</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-center">
                    <div className="bg-card p-2 rounded-xl border border-border">
                      <span className="block text-[10px] text-muted-foreground">1 - 9 Units</span>
                      <span className="font-bold text-foreground">Standard Price</span>
                    </div>
                    {product.tieredPricing.map((t, idx) => (
                      <div key={idx} className="bg-card p-2 rounded-xl border border-primary/30">
                        <span className="block text-[10px] text-muted-foreground">{t.minQty}+ Units</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">Extra {t.discount}% OFF</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="my-4 flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-black text-foreground">₹{finalPrice.toLocaleString('en-IN')}</span>
                {product.discountPercent > 0 && (
                  <span className="text-base text-muted-foreground line-through">₹{product.price}</span>
                )}
                <Badge variant="success">Save {product.discountPercent}% • GST 18% invoice included</Badge>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center border border-input rounded-xl bg-background p-1">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))} className={stepBtn}>
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 font-bold text-sm text-foreground min-w-[2.5rem] text-center" aria-live="polite">{quantity}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(quantity + 1)} className={stepBtn}>
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <Button onClick={handleAdd} className="flex-1 min-w-[12rem] h-12 gap-2">
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart (₹{(finalPrice * quantity).toLocaleString('en-IN')})</span>
                </Button>

                <Button
                  variant={inWishlist ? 'destructive' : 'outline'}
                  size="icon"
                  className="h-12 w-12"
                  onClick={handleWishlist}
                  aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                  aria-pressed={inWishlist}
                >
                  <Heart className={`w-5 h-5 ${inWishlist ? 'fill-current' : ''}`} />
                </Button>

                <Button
                  variant={inCompare ? 'default' : 'outline'}
                  size="icon"
                  className="h-12 w-12"
                  onClick={handleCompare}
                  aria-label="Add to compare"
                  aria-pressed={inCompare}
                >
                  <SlidersHorizontal className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-muted/60 rounded-xl text-xs">
                <span className="text-muted-foreground">Need 100+ bulk units for corporate office?</span>
                <Link href="/rfq" className="text-primary font-bold hover:underline flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Request Custom Quote
                </Link>
              </div>

              <div>
                <form onSubmit={handleCheckDelivery} className="flex gap-2">
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    maxLength={6}
                    placeholder="Enter 6-digit pincode"
                    aria-label="Delivery pincode"
                    className="flex-1"
                  />
                  <Button type="submit" variant="secondary">Check Delivery</Button>
                </form>
                {deliveryResult && (
                  <p role="status" className={`text-xs font-semibold mt-2 ${deliveryResult.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive'}`}>
                    {deliveryResult.text}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className={`${card} p-5 lg:p-8 space-y-6`}>
          <div role="tablist" aria-label="Product information" className="flex border-b border-border gap-6 text-sm font-bold overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                type="button"
                id={`tab-${t.key}`}
                aria-selected={activeTab === t.key}
                aria-controls={`panel-${t.key}`}
                onClick={() => setActiveTab(t.key)}
                className={`pb-3 -mb-px border-b-2 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:text-primary ${
                  activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'desc' && (
            <div role="tabpanel" id="panel-desc" aria-labelledby="tab-desc" className="space-y-4 text-sm text-muted-foreground leading-relaxed">
              <p>{product.description}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-border text-xs">
                {[
                  { Icon: Truck, color: 'text-primary', title: 'Scheduled Dispatch', text: 'Same day shipping for metro corporate hubs.' },
                  { Icon: ShieldCheck, color: 'text-emerald-500', title: '100% Authentic Brand', text: 'Sourced directly from authorized manufacturers.' },
                  { Icon: RotateCcw, color: 'text-amber-500', title: 'Easy Corporate Returns', text: '7-day hassle free replacement warranty.' },
                ].map(({ Icon, color, title, text }) => (
                  <div key={title} className="p-4 bg-muted/50 rounded-2xl border border-border space-y-1">
                    <Icon className={`w-5 h-5 ${color}`} />
                    <h4 className="font-bold text-foreground">{title}</h4>
                    <p className="text-muted-foreground">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'specs' && (
            <div role="tabpanel" id="panel-specs" aria-labelledby="tab-specs" className="divide-y divide-border border border-border rounded-2xl overflow-hidden text-xs">
              {Object.entries(product.specs).map(([key, val], i) => (
                <div key={key} className={`grid grid-cols-2 gap-3 p-3 ${i % 2 === 0 ? 'bg-muted/40' : 'bg-card'}`}>
                  <span className="font-bold text-muted-foreground">{key}</span>
                  <span className="font-semibold text-foreground">{val}</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div role="tabpanel" id="panel-reviews" aria-labelledby="tab-reviews" className="space-y-6">
              <form onSubmit={handleAddReview} className="p-4 bg-muted/50 rounded-2xl border border-border space-y-3">
                <h4 className="font-bold text-xs text-foreground">Write a Customer Review</h4>
                <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={star === reviewRating}
                      aria-label={`${star} star${star > 1 ? 's' : ''}`}
                      onClick={() => setReviewRating(star)}
                      className="p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Star className={`w-5 h-5 ${star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40'}`} />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with product quality and delivery..."
                  aria-label="Review comment"
                  className="w-full p-3 text-sm bg-background border border-input rounded-xl placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <Button type="submit" size="sm">Submit Review</Button>
              </form>

              <div className="space-y-3">
                {reviewsList.map((rev) => (
                  <div key={rev.id} className="p-4 bg-muted/30 rounded-2xl border border-border space-y-1">
                    <div className="flex justify-between items-center gap-2 text-xs">
                      <span className="font-bold text-foreground">{rev.name}</span>
                      <span className="text-muted-foreground flex-shrink-0">{rev.date}</span>
                    </div>
                    <div className="flex" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground pt-1">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {relatedProducts.length > 0 && (
          <section className="space-y-5">
            <h2 className="text-xl font-black tracking-tight text-foreground">Related Supplies in {product.categoryName}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
              {relatedProducts.map((rel) => {
                const relPrice = Math.round(rel.price * (1 - rel.discountPercent / 100));
                return (
                  <div key={rel.id} className={`${card} p-4 space-y-3 hover:shadow-md transition-shadow`}>
                    <img src={rel.images[0]} alt={rel.name} loading="lazy" className="h-40 w-full object-cover rounded-xl bg-muted" />
                    <Link href={`/product/${rel.id}`} className="font-bold text-xs text-foreground line-clamp-2 hover:text-primary transition-colors block">
                      {rel.name}
                    </Link>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-black text-foreground text-sm">₹{relPrice.toLocaleString('en-IN')}</span>
                      <Button
                        size="sm"
                        onClick={() => {
                          addToCart(rel, 1);
                          toast.success(`${rel.name} added to cart`);
                        }}
                      >
                        Add
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
