'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ProductType } from '@/data/productsData';

export interface CartItem {
  product: ProductType;
  quantity: number;
  selectedPrice: number;
}

interface CouponType {
  code: string;
  discountPercent: number;
  discountAmount?: number;
}

interface CartContextType {
  cart: CartItem[];
  wishlist: ProductType[];
  addToCart: (product: ProductType, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (product: ProductType) => void;
  isInWishlist: (productId: string) => boolean;
  coupon: CouponType | null;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  subtotal: number;
  tierDiscount: number;
  couponDiscount: number;
  gstTax: number;
  shippingFee: number;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<ProductType[]>([]);
  const [coupon, setCoupon] = useState<CouponType | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Load from local storage
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem('tranzita-cart');
      const savedWishlist = localStorage.getItem('tranzita-wishlist');
      if (savedCart) setCart(JSON.parse(savedCart));
      if (savedWishlist) setWishlist(JSON.parse(savedWishlist));
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('tranzita-cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('tranzita-wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const addToCart = (product: ProductType, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity, selectedPrice: product.price }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setCoupon(null);
  };

  const toggleWishlist = (product: ProductType) => {
    setWishlist((prev) => {
      const exists = prev.some((p) => p.id === product.id);
      if (exists) {
        return prev.filter((p) => p.id !== product.id);
      }
      return [...prev, product];
    });
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some((p) => p.id === productId);
  };

  const applyCoupon = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    if (cleanCode === 'WELCOME10') {
      setCoupon({ code: 'WELCOME10', discountPercent: 10 });
      return { success: true, message: '10% Welcome Discount applied!' };
    }
    if (cleanCode === 'BULK20') {
      setCoupon({ code: 'BULK20', discountPercent: 20 });
      return { success: true, message: '20% Corporate Bulk Discount applied!' };
    }
    if (cleanCode === 'PANTRY15') {
      setCoupon({ code: 'PANTRY15', discountPercent: 15 });
      return { success: true, message: '15% Pantry Special Discount applied!' };
    }
    return { success: false, message: 'Invalid or expired coupon code.' };
  };

  const removeCoupon = () => {
    setCoupon(null);
  };

  // Calculations
  const subtotal = cart.reduce((acc, item) => {
    const basePrice = item.product.price * (1 - item.product.discountPercent / 100);
    return acc + basePrice * item.quantity;
  }, 0);

  // Tiered bulk quantity discounts calculation
  const tierDiscount = cart.reduce((acc, item) => {
    if (!item.product.tieredPricing) return acc;
    const applicableTier = item.product.tieredPricing
      .slice()
      .reverse()
      .find((t) => item.quantity >= t.minQty);
    if (applicableTier) {
      const itemSubtotal = item.product.price * (1 - item.product.discountPercent / 100) * item.quantity;
      return acc + (itemSubtotal * applicableTier.discount) / 100;
    }
    return acc;
  }, 0);

  const discountedSubtotal = subtotal - tierDiscount;
  const couponDiscount = coupon
    ? (discountedSubtotal * coupon.discountPercent) / 100
    : 0;

  const afterDiscounts = Math.max(0, discountedSubtotal - couponDiscount);
  const gstTax = Math.round(afterDiscounts * 0.18); // 18% GST standard
  const shippingFee = afterDiscounts > 1000 || cart.length === 0 ? 0 : 99;
  const total = Math.round(afterDiscounts + gstTax + shippingFee);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlist,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        toggleWishlist,
        isInWishlist,
        coupon,
        applyCoupon,
        removeCoupon,
        isCartOpen,
        setIsCartOpen,
        subtotal,
        tierDiscount,
        couponDiscount,
        gstTax,
        shippingFee,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
