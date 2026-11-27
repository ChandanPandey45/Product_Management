'use client';

import React from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@/data/productsData';
import { ArrowRight, Layers } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function CategoryGrid() {
  return (
    <section className="py-14 sm:py-16 bg-muted/40 transition-colors">
      <div className="max-w-7xl mx-auto px-4">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-10">
          <div>
            <Badge variant="info" className="gap-1.5 px-3 py-1 uppercase tracking-wider mb-2">
              <Layers className="w-3.5 h-3.5" />
              <span>Explore All {CATEGORIES.length} Categories</span>
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              Curated Workplace Essentials
            </h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-xl">
              From morning breakfast and coffee to office electronics, stationery, and housekeeping tools.
            </p>
          </div>

          <Link
            href="/products"
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1 group"
          >
            <span>View All Products Catalogue</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Categories Visual Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/products?category=${cat.slug}`}
              className="group relative bg-card rounded-2xl overflow-hidden border border-border/80 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="relative h-44 w-full overflow-hidden bg-muted">
                <img
                  src={cat.image}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />

                <span className="absolute top-3 left-3 px-2.5 py-1 bg-slate-950/80 backdrop-blur-md text-white text-[10px] font-bold rounded-full border border-white/20">
                  {cat.itemCount} Items
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <h3 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                    {cat.description}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs font-semibold text-primary">
                  <span>Browse Products</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
