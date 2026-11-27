'use client';

import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { PRODUCTS, CATEGORIES, ProductType } from '@/data/productsData';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
  ShieldCheck,
  TrendingUp,
  ShoppingBag,
  Users,
  Package,
  Plus,
  Trash2,
  Search,
  PackageSearch,
} from 'lucide-react';

const emptyForm = {
  name: '',
  brand: 'Tranzita Executive',
  categorySlug: 'stationery-paper-essentials',
  price: '999',
  discountPercent: '10',
  stock: '100',
  description: '',
};

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('overview');

  const [productsList, setProductsList] = useState<ProductType[]>(PRODUCTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductType | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [newProd, setNewProd] = useState(emptyForm);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!newProd.name.trim()) e.name = 'Product title is required.';
    const price = Number(newProd.price);
    if (!newProd.price || isNaN(price) || price <= 0) e.price = 'Enter a price greater than 0.';
    const disc = Number(newProd.discountPercent);
    if (isNaN(disc) || disc < 0 || disc > 90) e.discountPercent = 'Discount must be between 0 and 90.';
    const stock = Number(newProd.stock);
    if (isNaN(stock) || stock < 0) e.stock = 'Stock cannot be negative.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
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
    setNewProd(emptyForm);
    setErrors({});
    toast.success('Product created and published to live catalog.');
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setProductsList(productsList.filter((p) => p.id !== deleteTarget.id));
    toast.success(`Deleted "${deleteTarget.name}".`);
    setDeleteTarget(null);
  };

  const filteredProds = productsList.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categoryCounts = useMemo(
    () => CATEGORIES.map((c) => ({ ...c, count: productsList.filter((p) => p.categorySlug === c.slug).length })),
    [productsList]
  );
  const lowStock = productsList.filter((p) => p.stock < 30);

  const stats = [
    { label: 'Total Revenue', value: '₹4,850,000', note: '+18.4% from last month', Icon: TrendingUp, tone: 'text-emerald-600 dark:text-emerald-400' },
    { label: 'Orders Processed', value: '1,248', note: '98.2% same-day fulfilled', Icon: ShoppingBag, tone: 'text-primary' },
    { label: 'Corporate Clients', value: '482', note: 'Active Net 30 accounts', Icon: Users, tone: 'text-indigo-600 dark:text-indigo-400' },
    { label: 'Active Products', value: String(productsList.length), note: `Across ${CATEGORIES.length} categories`, Icon: Package, tone: 'text-amber-600 dark:text-amber-400' },
  ];

  const fieldLabel = 'block text-xs font-bold text-foreground mb-1.5';
  const fieldError = 'mt-1 text-[11px] font-semibold text-destructive';

  return (
    <div className="py-8 sm:py-10 bg-background min-h-screen">
      <div className="max-w-7xl mx-auto px-4 space-y-6">
        {/* Admin Header */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">Tranzita Admin Portal</h1>
              <p className="text-xs text-muted-foreground font-medium">
                Enterprise product catalog & order management{user?.name ? ` • ${user.name}` : ''}
              </p>
            </div>
          </div>
          <Button onClick={() => setIsAddModalOpen(true)} className="gap-1.5">
            <Plus className="w-4 h-4" /> Add New Product
          </Button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ label, value, note, Icon, tone }) => (
            <Card key={label}>
              <CardContent className="p-5 space-y-2">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider">{label}</span>
                  <Icon className={`w-5 h-5 ${tone}`} aria-hidden="true" />
                </div>
                <p className="text-2xl font-black text-foreground">{value}</p>
                <p className={`text-[11px] font-semibold ${tone}`}>{note}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <Card>
          <CardContent className="p-4 sm:p-6 space-y-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <div className="overflow-x-auto">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="products">Product Inventory ({productsList.length})</TabsTrigger>
                  <TabsTrigger value="categories">Categories ({CATEGORIES.length})</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="overview">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-border p-4 space-y-3">
                    <h3 className="text-sm font-bold text-foreground">Low stock alerts</h3>
                    {lowStock.slice(0, 5).map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground truncate pr-3">{p.name}</span>
                        <Badge variant="warning">{p.stock} left</Badge>
                      </div>
                    ))}
                    {lowStock.length === 0 && (
                      <p className="text-xs text-muted-foreground">All products are well stocked.</p>
                    )}
                  </div>
                  <div className="rounded-2xl border border-border p-4 space-y-3">
                    <h3 className="text-sm font-bold text-foreground">Recently added</h3>
                    {productsList.slice(0, 5).map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground truncate pr-3">{p.name}</span>
                        <span className="font-mono text-muted-foreground">{p.sku}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="products">
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" aria-hidden="true" />
                      <Input
                        type="search"
                        aria-label="Search products by SKU or name"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search SKU or Name..."
                        className="pl-9 text-xs"
                      />
                    </div>
                    <span className="text-xs text-muted-foreground font-medium">
                      Showing {Math.min(filteredProds.length, 15)} of {filteredProds.length} items
                    </span>
                  </div>

                  {filteredProds.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border py-14 text-center space-y-2">
                      <PackageSearch className="w-10 h-10 mx-auto text-muted-foreground/60" />
                      <p className="text-sm font-bold text-foreground">No products found</p>
                      <p className="text-xs text-muted-foreground">Try a different SKU or product name.</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Product</TableHead>
                          <TableHead>Category</TableHead>
                          <TableHead>Price</TableHead>
                          <TableHead>Stock</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredProds.slice(0, 15).map((prod) => (
                          <TableRow key={prod.id}>
                            <TableCell>
                              <div className="flex items-center gap-3 min-w-[220px]">
                                <img src={prod.images[0]} alt="" className="w-10 h-10 object-cover rounded-lg border border-border" />
                                <div className="min-w-0">
                                  <p className="font-bold text-xs text-foreground line-clamp-1">{prod.name}</p>
                                  <span className="text-[10px] text-muted-foreground font-mono">SKU: {prod.sku}</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">{prod.categoryName}</TableCell>
                            <TableCell className="text-xs font-bold text-foreground">₹{prod.price.toLocaleString('en-IN')}</TableCell>
                            <TableCell>
                              <Badge variant={prod.stock < 30 ? 'warning' : 'success'}>{prod.stock} Units</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                aria-label={`Delete ${prod.name}`}
                                onClick={() => setDeleteTarget(prod)}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="categories">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categoryCounts.map((c) => (
                    <div key={c.id} className="rounded-2xl border border-border p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{c.name}</p>
                        <p className="text-[11px] text-muted-foreground font-mono truncate">{c.slug}</p>
                      </div>
                      <Badge variant="info">{c.count} products</Badge>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Add Product Dialog */}
      <Dialog
        open={isAddModalOpen}
        onOpenChange={(o) => {
          setIsAddModalOpen(o);
          if (!o) setErrors({});
        }}
      >
        <DialogHeader>
          <DialogTitle>Add New Catalog Product</DialogTitle>
          <DialogDescription>Publish a new item to the live catalog.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleAddProduct} noValidate className="space-y-4">
          <div>
            <label htmlFor="prod-name" className={fieldLabel}>Product Title *</label>
            <Input
              id="prod-name"
              value={newProd.name}
              aria-invalid={!!errors.name}
              onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
              placeholder="e.g. Executive Gel Pens 20-Pack"
            />
            {errors.name && <p className={fieldError}>{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className={fieldLabel}>Category</span>
              <Select
                ariaLabel="Category"
                value={newProd.categorySlug}
                onValueChange={(v) => setNewProd({ ...newProd, categorySlug: v })}
                options={CATEGORIES.map((c) => ({ value: c.slug, label: c.name }))}
              />
            </div>
            <div>
              <label htmlFor="prod-price" className={fieldLabel}>Price (₹) *</label>
              <Input
                id="prod-price"
                type="number"
                min={1}
                value={newProd.price}
                aria-invalid={!!errors.price}
                onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
              />
              {errors.price && <p className={fieldError}>{errors.price}</p>}
            </div>
            <div>
              <label htmlFor="prod-disc" className={fieldLabel}>Discount (%)</label>
              <Input
                id="prod-disc"
                type="number"
                min={0}
                max={90}
                value={newProd.discountPercent}
                aria-invalid={!!errors.discountPercent}
                onChange={(e) => setNewProd({ ...newProd, discountPercent: e.target.value })}
              />
              {errors.discountPercent && <p className={fieldError}>{errors.discountPercent}</p>}
            </div>
            <div>
              <label htmlFor="prod-stock" className={fieldLabel}>Stock (units)</label>
              <Input
                id="prod-stock"
                type="number"
                min={0}
                value={newProd.stock}
                aria-invalid={!!errors.stock}
                onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
              />
              {errors.stock && <p className={fieldError}>{errors.stock}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className={fieldLabel}>Description</label>
            <Textarea
              id="prod-desc"
              rows={3}
              value={newProd.description}
              onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
              placeholder="Optional short description"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm">Publish Product</Button>
          </DialogFooter>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete product?"
        description={deleteTarget ? `"${deleteTarget.name}" will be removed from the catalog.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
