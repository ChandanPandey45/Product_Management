'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { PRODUCTS, ProductType } from '@/data/productsData';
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
  MessageSquare,
  Sparkles,
  ChevronRight
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;

  const product = PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0];

  const { addToCart, toggleWishlist, isInWishlist } = useCart();
  const { addToCompare, isInCompare } = useCompare();

  const [selectedImage, setSelectedImage] = useState(product.images[0]);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'reviews'>('desc');
  const [pincode, setPincode] = useState('');
  const [deliveryResult, setDeliveryResult] = useState<string | null>(null);

  // Review Form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewsList, setReviewsList] = useState([
    { id: '1', name: 'Rohan Sharma (Procurement Head)', rating: 5, date: '2 days ago', comment: 'Extremely satisfied with the product quality and instant GST billing!' },
    { id: '2', name: 'Ananya Verma (Office Manager)', rating: 4, date: '1 week ago', comment: 'Delivered fast within 24 hours. Tiered bulk discounts helped save our budget.' },
  ]);

  const finalPrice = Math.round(product.price * (1 - product.discountPercent / 100));
  const inWishlist = isInWishlist(product.id);
  const inCompare = isInCompare(product.id);

  // Related products in same category
  const relatedProducts = PRODUCTS.filter(
    (p) => p.categorySlug === product.categorySlug && p.id !== product.id
  ).slice(0, 4);

  const handleCheckDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (pincode.trim().length >= 6) {
      setDeliveryResult('⚡ Express Delivery Available! Guaranteed delivery by Tomorrow, 5 PM.');
    } else {
      setDeliveryResult('Please enter a valid 6-digit Pincode.');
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
    alert('Thank you! Your product review has been submitted.');
  };

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-12">
        {/* Breadcrumb Navigation */}
        <div className="text-xs text-slate-500 flex items-center gap-1">
          <Link href="/" className="hover:underline">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href="/products" className="hover:underline">Products</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href={`/products?category=${product.categorySlug}`} className="hover:underline">
            {product.categoryName}
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-xs">{product.name}</span>
        </div>

        {/* Top Product Section (Gallery + Details) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 lg:p-8 border border-slate-200 dark:border-slate-800 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Gallery (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="h-96 w-full rounded-2xl bg-slate-100 dark:bg-slate-950 overflow-hidden border border-slate-200 dark:border-slate-800">
              <img
                src={selectedImage}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Thumbnail Strip */}
            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(img)}
                    className={`w-20 h-20 rounded-xl border-2 overflow-hidden flex-shrink-0 transition-all ${
                      selectedImage === img
                        ? 'border-tranzita-500 scale-105 shadow'
                        : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="Thumb" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Summary (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="px-3 py-1 bg-tranzita-50 dark:bg-tranzita-950 text-tranzita-600 dark:text-tranzita-400 font-extrabold text-xs rounded-full border border-tranzita-200 dark:border-tranzita-800">
                  {product.brand} Official
                </span>
                <span className="text-xs font-mono text-slate-400">SKU: {product.sku}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                {product.name}
              </h1>

              {/* Rating & Stock Badges */}
              <div className="flex items-center gap-4 my-3 text-xs">
                <div className="flex items-center gap-1 text-amber-500">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span className="font-bold text-slate-800 dark:text-slate-200">{product.rating}</span>
                  <span className="text-slate-400">({product.reviewCount} Reviews)</span>
                </div>
                <span className="text-slate-300">|</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> In Stock ({product.stock} Units)
                </span>
              </div>

              {/* Tiered Pricing Breaks Table */}
              {product.tieredPricing && (
                <div className="my-4 p-4 bg-tranzita-50/60 dark:bg-slate-800/60 rounded-2xl border border-tranzita-200 dark:border-tranzita-800 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-tranzita-700 dark:text-tranzita-300">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Corporate Tiered Quantity Discounts</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-center">
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="block text-[10px] text-slate-400">1 - 9 Units</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">Standard Price</span>
                    </div>
                    {product.tieredPricing.map((t, idx) => (
                      <div key={idx} className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-tranzita-300 dark:border-tranzita-700">
                        <span className="block text-[10px] text-slate-400">{t.minQty}+ Units</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">Extra {t.discount}% OFF</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pricing */}
              <div className="my-4 flex items-baseline gap-3">
                <span className="text-3xl font-black text-slate-900 dark:text-white">
                  ₹{finalPrice.toLocaleString()}
                </span>
                {product.discountPercent > 0 && (
                  <span className="text-base text-slate-400 line-through">
                    ₹{product.price}
                  </span>
                )}
                <span className="text-xs text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950/50 px-2 py-1 rounded-lg">
                  Save {product.discountPercent}% • Tax Invoice (GST 18%) Included
                </span>
              </div>
            </div>

            {/* Actions (Quantity + Add Cart + Wishlist + Compare + RFQ) */}
            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-4">
                {/* Quantity Modifier */}
                <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 font-bold text-sm text-slate-900 dark:text-white">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={() => addToCart(product, quantity)}
                  className="flex-1 py-3 px-6 bg-tranzita-600 hover:bg-tranzita-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg hover:scale-105 transition-all"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart (₹{(finalPrice * quantity).toLocaleString()})</span>
                </button>

                <button
                  onClick={() => toggleWishlist(product)}
                  className={`p-3 rounded-xl border transition-all ${
                    inWishlist
                      ? 'bg-rose-500 text-white border-rose-500'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-50'
                  }`}
                  title="Wishlist"
                >
                  <Heart className="w-5 h-5" />
                </button>

                <button
                  onClick={() => addToCompare(product)}
                  className={`p-3 rounded-xl border transition-all ${
                    inCompare
                      ? 'bg-tranzita-600 text-white border-tranzita-600'
                      : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-tranzita-50'
                  }`}
                  title="Compare Specs"
                >
                  <SlidersHorizontal className="w-5 h-5" />
                </button>
              </div>

              {/* RFQ Quote Link */}
              <div className="flex items-center justify-between p-3 bg-slate-100 dark:bg-slate-800/60 rounded-xl text-xs">
                <span className="text-slate-600 dark:text-slate-300">Need 100+ bulk units for corporate office?</span>
                <Link href="/rfq" className="text-tranzita-600 dark:text-tranzita-400 font-bold hover:underline flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Request Custom Quote
                </Link>
              </div>

              {/* Delivery Estimator Form */}
              <div className="pt-2">
                <form onSubmit={handleCheckDelivery} className="flex gap-2">
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    maxLength={6}
                    placeholder="Enter 6-digit Pincode..."
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                  />
                  <button type="submit" className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-semibold">
                    Check Delivery
                  </button>
                </form>
                {deliveryResult && (
                  <p className="text-xs font-semibold mt-2 text-tranzita-600 dark:text-tranzita-400">
                    {deliveryResult}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Section: Description, Specifications, Reviews */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 lg:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 text-sm font-bold">
            <button
              onClick={() => setActiveTab('desc')}
              className={`pb-3 border-b-2 transition-colors ${
                activeTab === 'desc'
                  ? 'border-tranzita-600 text-tranzita-600 dark:text-tranzita-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Product Overview & Details
            </button>
            <button
              onClick={() => setActiveTab('specs')}
              className={`pb-3 border-b-2 transition-colors ${
                activeTab === 'specs'
                  ? 'border-tranzita-600 text-tranzita-600 dark:text-tranzita-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Specifications Table
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`pb-3 border-b-2 transition-colors ${
                activeTab === 'reviews'
                  ? 'border-tranzita-600 text-tranzita-600 dark:text-tranzita-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Customer Reviews ({reviewsList.length})
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'desc' && (
            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>{product.description}</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <Truck className="w-5 h-5 text-tranzita-600" />
                  <h4 className="font-bold text-slate-900 dark:text-white">Scheduled Dispatch</h4>
                  <p className="text-slate-500">Same day shipping for metro corporate hubs.</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h4 className="font-bold text-slate-900 dark:text-white">100% Authentic Brand</h4>
                  <p className="text-slate-500">Sourced directly from authorized manufacturers.</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-700/60 space-y-1">
                  <RotateCcw className="w-5 h-5 text-amber-500" />
                  <h4 className="font-bold text-slate-900 dark:text-white">Easy Corporate Returns</h4>
                  <p className="text-slate-500">7-day hassle free replacement warranty.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'specs' && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden text-xs">
              {Object.entries(product.specs).map(([key, val]) => (
                <div key={key} className="grid grid-cols-2 p-3 bg-slate-50 dark:bg-slate-800/30">
                  <span className="font-bold text-slate-500">{key}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{val}</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {/* Add Review Form */}
              <form onSubmit={handleAddReview} className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white">Write a Customer Review</h4>
                <div className="flex gap-1 text-amber-500">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1"
                    >
                      <Star className={`w-5 h-5 ${star <= reviewRating ? 'fill-amber-400' : 'text-slate-300'}`} />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with product quality and delivery..."
                  className="w-full p-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-tranzita-500"
                />
                <button type="submit" className="px-4 py-2 bg-tranzita-600 text-white rounded-xl text-xs font-bold shadow">
                  Submit Review
                </button>
              </form>

              {/* Review Cards List */}
              <div className="space-y-3">
                {reviewsList.map((rev) => (
                  <div key={rev.id} className="p-4 bg-slate-50 dark:bg-slate-800/30 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">{rev.name}</span>
                      <span className="text-slate-400">{rev.date}</span>
                    </div>
                    <div className="flex text-amber-500 text-xs">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Related Supplies in {product.categoryName}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {relatedProducts.map((rel) => (
                <div key={rel.id} className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                  <img src={rel.images[0]} alt={rel.name} className="h-40 w-full object-cover rounded-2xl bg-slate-100" />
                  <Link href={`/product/${rel.id}`} className="font-bold text-xs text-slate-900 dark:text-white line-clamp-2 hover:text-tranzita-600">
                    {rel.name}
                  </Link>
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-black text-slate-900 dark:text-white">₹{Math.round(rel.price * (1 - rel.discountPercent / 100))}</span>
                    <button onClick={() => addToCart(rel, 1)} className="px-2.5 py-1 bg-tranzita-600 text-white rounded-lg text-xs font-bold">Add</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
