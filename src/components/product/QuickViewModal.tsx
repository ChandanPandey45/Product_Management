'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ProductType } from '@/data/productsData';
import { useCart } from '@/context/CartContext';
import { Star, ShoppingBag, CheckCircle2, Plus, Minus, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Props {
  product: ProductType;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: Props) {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(product.images[0]);

  const finalPrice = Math.round(product.price * (1 - product.discountPercent / 100));

  const handleAddToCart = () => {
    addToCart(product, quantity);
    toast.success(`${quantity} x ${product.name} added to cart`);
    onClose();
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }} className="max-w-3xl p-0 overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 sm:p-6">
        <div className="space-y-3">
          <div className="h-64 sm:h-72 w-full rounded-2xl bg-muted overflow-hidden border border-border">
            <img src={selectedImage} alt={product.name} className="w-full h-full object-cover" />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  aria-label={`Show image ${idx + 1}`}
                  aria-pressed={selectedImage === img}
                  className={`w-16 h-16 flex-shrink-0 rounded-xl border-2 overflow-hidden transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selectedImage === img ? 'border-primary' : 'border-border opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between gap-4 min-w-0">
          <div>
            <DialogHeader className="mb-2 pr-8">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-primary">{product.brand}</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground font-mono">{product.sku}</span>
              </div>
              <DialogTitle className="text-xl leading-snug">{product.name}</DialogTitle>
              <DialogDescription className="sr-only">Quick view of {product.name}</DialogDescription>
            </DialogHeader>

            <div className="flex flex-wrap items-center gap-3 mb-3 text-xs">
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span className="font-bold text-foreground">{product.rating}</span>
                <span className="text-muted-foreground">({product.reviewCount} reviews)</span>
              </div>
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="w-3 h-3" /> In Stock ({product.stock})
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-4">{product.description}</p>

            <dl className="mt-3 p-3 bg-muted/60 rounded-2xl border border-border text-xs space-y-1.5">
              {Object.entries(product.specs).map(([key, val]) => (
                <div key={key} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="font-semibold text-foreground text-right">{val}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="space-y-4 pt-3 border-t border-border">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="text-2xl font-black text-foreground">₹{finalPrice.toLocaleString('en-IN')}</span>
              {product.discountPercent > 0 && (
                <span className="text-sm text-muted-foreground line-through">₹{product.price}</span>
              )}
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold ml-auto">GST Invoice Included</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center border border-input rounded-xl bg-background">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-2.5 text-muted-foreground hover:text-foreground rounded-l-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-3 font-bold text-sm text-foreground min-w-[2rem] text-center" aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity(quantity + 1)}
                  className="p-2.5 text-muted-foreground hover:text-foreground rounded-r-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <Button onClick={handleAddToCart} className="flex-1 gap-2">
                <ShoppingBag className="w-4 h-4" />
                <span>Add (₹{(finalPrice * quantity).toLocaleString('en-IN')})</span>
              </Button>
            </div>

            <Link
              href={`/product/${product.id}`}
              onClick={onClose}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
            >
              View full details <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
