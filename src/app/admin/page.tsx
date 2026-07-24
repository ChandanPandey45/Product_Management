'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { PRODUCTS, CATEGORIES, ProductType } from '@/data/productsData';
import {
  ShieldCheck,
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  Layers,
  FileText,
  Plus,
  Edit,
  Trash2,
  Percent,
  Search,
  CheckCircle2,
  X
} from 'lucide-react';

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'categories' | 'rfqs' | 'coupons'>('overview');

  const [productsList, setProductsList] = useState<ProductType[]>(PRODUCTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New Product Form
  const [newProd, setNewProd] = useState({
    name: '',
    brand: 'Tranzita Executive',
    categorySlug: 'stationery-paper-essentials',
    price: 999,
    discountPercent: 10,
    stock: 100,
    description: '',
  });

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const created: ProductType = {
      id: `prod-${Date.now()}`,
      name: newProd.name,
      slug: newProd.name.toLowerCase().replace(/ /g, '-'),
      sku: `TRZ-${Math.floor(1000 + Math.random() * 9000)}`,
      description: newProd.description || 'Premium corporate office essential product.',
      price: Number(newProd.price),
      discountPercent: Number(newProd.discountPercent),
      stock: Number(newProd.stock),
      rating: 4.8,
      reviewCount: 1,
      brand: newProd.brand,
      categorySlug: newProd.categorySlug,
      categoryName: CATEGORIES.find((c) => c.slug === newProd.categorySlug)?.name || 'Stationery',
      images: ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?q=80&w=800&auto=format&fit=crop'],
      specs: { Packaging: 'Box', Origin: 'Made in India' },
    };

    setProductsList([created, ...productsList]);
    setIsAddModalOpen(false);
    alert('Product created and published to live catalog!');
  };

  const handleDeleteProduct = (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      setProductsList(productsList.filter((p) => p.id !== id));
    }
  };

  const filteredProds = productsList.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-8">
        {/* Admin Header */}
        <div className="bg-gradient-to-r from-corporate-navy via-slate-900 to-tranzita-950 rounded-3xl p-6 text-white shadow-xl flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center font-black text-xl shadow">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold">Tranzita Admin Portal</h1>
              <p className="text-xs text-slate-300">Enterprise Product Catalog & Order Management Suite</p>
            </div>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 bg-tranzita-500 hover:bg-tranzita-600 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Add New Product
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase">Total Revenue</span>
              <TrendingUp className="w-5 h-5 text-emerald-500" />
            </div>
            <span className="text-2xl font-black text-slate-900 dark:text-white">₹4,850,000</span>
            <p className="text-[10px] text-emerald-600 font-semibold">+18.4% from last month</p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase">Orders Processed</span>
              <ShoppingBag className="w-5 h-5 text-tranzita-500" />
            </div>
            <span className="text-2xl font-black text-slate-900 dark:text-white">1,248</span>
            <p className="text-[10px] text-slate-500 font-semibold">98.2% Same-day fulfilled</p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase">Corporate Clients</span>
              <Users className="w-5 h-5 text-indigo-500" />
            </div>
            <span className="text-2xl font-black text-slate-900 dark:text-white">482</span>
            <p className="text-[10px] text-indigo-600 font-semibold">Active Net 30 accounts</p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase">Active Products</span>
              <Package className="w-5 h-5 text-amber-500" />
            </div>
            <span className="text-2xl font-black text-slate-900 dark:text-white">{productsList.length}</span>
            <p className="text-[10px] text-amber-600 font-semibold">Across 13 Categories</p>
          </div>
        </div>

        {/* Admin Tabs */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex border-b border-slate-100 dark:border-slate-800 gap-4 text-xs font-bold">
            <button
              onClick={() => setActiveTab('overview')}
              className={`pb-3 border-b-2 ${activeTab === 'overview' ? 'border-tranzita-600 text-tranzita-600' : 'text-slate-500'}`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`pb-3 border-b-2 ${activeTab === 'products' ? 'border-tranzita-600 text-tranzita-600' : 'text-slate-500'}`}
            >
              Product Inventory ({productsList.length})
            </button>
            <button
              onClick={() => setActiveTab('categories')}
              className={`pb-3 border-b-2 ${activeTab === 'categories' ? 'border-tranzita-600 text-tranzita-600' : 'text-slate-500'}`}
            >
              Categories ({CATEGORIES.length})
            </button>
          </div>

          {activeTab === 'products' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <div className="relative w-72">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search SKU or Name..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>

                <span className="text-xs text-slate-500">Showing {filteredProds.length} items</span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto border rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold uppercase">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredProds.slice(0, 15).map((prod) => (
                      <tr key={prod.id}>
                        <td className="p-3 flex items-center gap-3">
                          <img src={prod.images[0]} alt="p" className="w-10 h-10 object-cover rounded-lg border" />
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{prod.name}</p>
                            <span className="text-[10px] text-slate-400 font-mono">SKU: {prod.sku}</span>
                          </div>
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300">{prod.categoryName}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white">₹{prod.price}</td>
                        <td className="p-3 text-emerald-600 font-bold">{prod.stock} Units</td>
                        <td className="p-3 text-right">
                          <button onClick={() => handleDeleteProduct(prod.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Add Product Modal */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border rounded-3xl p-6 max-w-lg w-full space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-base text-slate-900 dark:text-white">Add New Catalog Product</h3>
                <button onClick={() => setIsAddModalOpen(false)}><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleAddProduct} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">Product Title</label>
                  <input
                    type="text"
                    required
                    value={newProd.name}
                    onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Category</label>
                    <select
                      value={newProd.categorySlug}
                      onChange={(e) => setNewProd({ ...newProd, categorySlug: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold mb-1">Price (₹)</label>
                    <input
                      type="number"
                      required
                      value={newProd.price}
                      onChange={(e) => setNewProd({ ...newProd, price: Number(e.target.value) })}
                      className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border rounded-xl"
                    />
                  </div>
                </div>

                <button type="submit" className="w-full py-3 bg-tranzita-600 text-white font-bold rounded-xl">
                  Publish Product
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
